const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = process.cwd();
const handler = require(path.join(root, 'api', 'config.js'));

for (const file of ['api/config.js', 'api/health.js', 'api/public-config.js', 'api/errors.js', 'api/account.js', 'api/admin.js', 'api/_lib/common.js']) {
  execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'ignore' });
}

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spendwise-config-'));
const envFile = path.join(tempDir, '.env.local');
fs.writeFileSync(
  envFile,
  'SUPABASE_URL=https://local.supabase.co\nSUPABASE_ANON_KEY=sb_publishable_local_test\n'
);

function invoke() {
  let status;
  let body;
  const response = {
    setHeader() {},
    status(value) {
      status = value;
      return this;
    },
    json(value) {
      body = value;
      return this;
    }
  };
  handler({ method: 'GET' }, response);
  return { status, body };
}

(async function runTests() {
try {
  process.chdir(tempDir);
  process.env.NODE_ENV = 'development';
  delete process.env.VERCEL_ENV;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;

  let result = invoke();
  assert.strictEqual(result.status, 200);
  assert.deepStrictEqual(Object.keys(result.body).sort(), ['anonKey', 'url']);
  assert.strictEqual(result.body.url, 'https://local.supabase.co');
  assert.strictEqual(result.body.anonKey, 'sb_publishable_local_test');

  process.env.SUPABASE_URL = 'https://environment.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'sb_publishable_environment_test';
  result = invoke();
  assert.strictEqual(result.status, 200);
  assert.strictEqual(result.body.url, 'https://environment.supabase.co');
  assert.strictEqual(result.body.anonKey, 'sb_publishable_environment_test');

  process.env.SUPABASE_ANON_KEY = 'sb_secret_test';
  assert.strictEqual(invoke().status, 503);

  process.env.VERCEL_ENV = 'production';
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  assert.strictEqual(invoke().status, 503);

  // Verify admin endpoint rejects unauthenticated requests cleanly (401 or 503)
  const adminHandler = require(path.join(root, 'api', 'admin.js'));
  let adminStatus;
  let adminBody;
  await adminHandler(
    { method: 'GET', headers: {}, query: { action: 'overview' }, socket: { remoteAddress: '127.0.0.1' } },
    {
      setHeader() {},
      status(v) { adminStatus = v; return this; },
      json(v) { adminBody = v; return this; }
    }
  );
  assert.ok([401, 503].includes(adminStatus), `Expected 401/503 for unauthenticated admin request, got ${adminStatus}`);
  assert.ok(adminBody && adminBody.error);
  console.log('Config and API security verification passed.');
} finally {
  process.chdir(root);
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.VERCEL_ENV;
  delete process.env.NODE_ENV;
  fs.unlinkSync(envFile);
  fs.rmdirSync(tempDir);
}
})();

const fs = require('fs');
const path = require('path');

function parseEnvFile(source) {
  const values = {};
  const allowedNames = new Set(['SUPABASE_URL', 'SUPABASE_ANON_KEY']);
  for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || !allowedNames.has(match[1])) continue;

    let value = match[2];
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1).replace(/\\n/g, '\n').replace(/\\r/g, '\r');
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }
    values[match[1]] = value;
  }
  return values;
}

function getLocalDevelopmentConfig() {
  const isLocalDevelopment = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === 'development'
    : process.env.NODE_ENV === 'development';
  if (!isLocalDevelopment) {
    return {};
  }

  try {
    return parseEnvFile(fs.readFileSync(path.join(process.cwd(), '.env.local'), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
}

function isBrowserSafeKey(value) {
  if (value.startsWith('sb_publishable_')) return true;
  if (value.startsWith('sb_secret_')) return false;

  const parts = value.split('.');
  if (parts.length !== 3) return false;
  try {
    const encodedPayload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64').toString('utf8'));
    return payload.role === 'anon';
  } catch (_error) {
    return false;
  }
}

module.exports = function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    response.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  const localConfig = getLocalDevelopmentConfig();
  const url = process.env.SUPABASE_URL || localConfig.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || localConfig.SUPABASE_ANON_KEY;
  let validProjectUrl = false;
  try {
    validProjectUrl = new URL(url).protocol === 'https:';
  } catch (_error) {
    validProjectUrl = false;
  }

  if (!validProjectUrl || !anonKey || !isBrowserSafeKey(anonKey)) {
    response.status(503).json({ error: 'Supabase browser configuration is missing or invalid.' });
    return;
  }

  response.status(200).json({ url, anonKey });
};

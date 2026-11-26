const fs = require('fs');
const path = require('path');

function parseEnvFile(source) {
  const values = {};
  for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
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

function getRuntimeEnv() {
  const isLocalDevelopment = process.env.VERCEL_ENV
    ? process.env.VERCEL_ENV === 'development'
    : process.env.NODE_ENV === 'development';

  let local = {};
  if (isLocalDevelopment) {
    try {
      local = parseEnvFile(fs.readFileSync(path.join(process.cwd(), '.env.local'), 'utf8'));
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }
  }

  return {
    supabaseUrl: process.env.SUPABASE_URL || local.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || local.SUPABASE_ANON_KEY || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || local.SUPABASE_SERVICE_ROLE_KEY || '',
    appVersion: process.env.SPENDWISE_APP_VERSION || '2.0.0'
  };
}

// Simple in-memory rate limiter for serverless / dev processes
const rateBuckets = new Map();
function checkRateLimit(key, maxRequests = 30, windowMs = 60000) {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.rawBody === 'string' && req.rawBody) return JSON.parse(req.rawBody);
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : {};
}

async function verifyCallerJwt(req, env) {
  const authHeader = req.headers?.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || !env.supabaseUrl || !env.supabaseAnonKey) return null;

  const userRes = await fetch(`${env.supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: env.supabaseAnonKey,
      Authorization: `Bearer ${token}`
    }
  });
  if (!userRes.ok) return null;
  const user = await userRes.json();
  return { user, token };
}

async function supabaseRest(env, restPath, options = {}) {
  const key = options.useServiceRole ? env.serviceRoleKey : env.supabaseAnonKey;
  const bearer = options.bearer || key;
  const headers = {
    apikey: key,
    Authorization: `Bearer ${bearer}`,
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const res = await fetch(`${env.supabaseUrl}/rest/v1/${restPath}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: res.ok, status: res.status, data };
}

module.exports = {
  getRuntimeEnv,
  checkRateLimit,
  getClientIp,
  readJsonBody,
  verifyCallerJwt,
  supabaseRest
};

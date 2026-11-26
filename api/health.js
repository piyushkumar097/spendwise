const { getRuntimeEnv } = require('./_lib/common');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const env = getRuntimeEnv();
  const started = Date.now();
  const checks = {
    supabaseConfigured: Boolean(env.supabaseUrl && env.supabaseAnonKey),
    serviceRoleConfigured: Boolean(env.serviceRoleKey),
    authReachable: false,
    authProviders: { email: false, google: false },
    databaseReachable: false,
    saasSchemaApplied: false,
    latencyMs: 0
  };

  if (checks.supabaseConfigured) {
    try {
      const authRes = await fetch(`${env.supabaseUrl}/auth/v1/settings`, {
        headers: { apikey: env.supabaseAnonKey }
      });
      if (authRes.ok) {
        const settings = await authRes.json();
        checks.authReachable = true;
        checks.authProviders = {
          email: Boolean(settings?.external?.email),
          google: Boolean(settings?.external?.google)
        };
      }
    } catch {
      checks.authReachable = false;
    }

    try {
      const legacyProbe = await fetch(`${env.supabaseUrl}/rest/v1/spendwise_user_data?select=user_id&limit=1`, {
        headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${env.supabaseAnonKey}` }
      });
      // 401/403 means table exists with RLS enforced; 200 also means reachable
      checks.databaseReachable = [200, 401, 403].includes(legacyProbe.status);

      const sysProbe = await fetch(`${env.supabaseUrl}/rest/v1/system_settings?select=id&limit=1`, {
        headers: { apikey: env.supabaseAnonKey, Authorization: `Bearer ${env.supabaseAnonKey}` }
      });
      checks.saasSchemaApplied = sysProbe.status === 200;
    } catch {
      checks.databaseReachable = false;
    }
  }

  checks.latencyMs = Date.now() - started;

  const status = checks.supabaseConfigured && checks.authReachable && checks.databaseReachable ? 'healthy' : 'degraded';
  return res.status(status === 'healthy' ? 200 : 503).json({
    status,
    version: env.appVersion,
    timestamp: new Date().toISOString(),
    checks
  });
};

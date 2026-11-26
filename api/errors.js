const { checkRateLimit, getClientIp, getRuntimeEnv, readJsonBody, supabaseRest, verifyCallerJwt } = require('./_lib/common');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`err:${ip}`, 20, 60000)) {
    return res.status(429).json({ error: 'Too many requests. Please slow down.' });
  }

  try {
    const body = await readJsonBody(req);
    const message = String(body?.message || '').slice(0, 500).trim();
    if (!message) {
      return res.status(400).json({ error: 'Error message is required.' });
    }

    const env = getRuntimeEnv();
    const caller = await verifyCallerJwt(req, env);

    if (env.supabaseUrl && env.serviceRoleKey) {
      await supabaseRest(env, 'error_logs', {
        method: 'POST',
        useServiceRole: true,
        body: {
          user_id: caller?.user?.id || null,
          route: String(body?.route || '').slice(0, 200),
          message,
          stack: String(body?.stack || '').slice(0, 1500),
          severity: ['warning', 'error', 'fatal'].includes(body?.severity) ? body.severity : 'error',
          metadata: { source: 'client' }
        }
      });
    }

    return res.status(202).json({ accepted: true });
  } catch {
    return res.status(400).json({ error: 'Invalid error report payload.' });
  }
};

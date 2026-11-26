const { checkRateLimit, getClientIp, getRuntimeEnv, readJsonBody, supabaseRest, verifyCallerJwt } = require('./_lib/common');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const ip = getClientIp(req);
  if (!checkRateLimit(`acct:${ip}`, 25, 60000)) {
    return res.status(429).json({ error: 'Rate limit exceeded. Try again shortly.' });
  }

  const env = getRuntimeEnv();
  const caller = await verifyCallerJwt(req, env);
  if (!caller) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const action = String(req.query?.action || '');

  if (req.method === 'GET' && action === 'role') {
    const resRole = await supabaseRest(
      env,
      `user_roles?user_id=eq.${encodeURIComponent(caller.user.id)}&select=role`,
      { bearer: caller.token }
    );
    if (!resRole.ok) {
      return res.status(200).json({ role: 'user', schemaApplied: false });
    }
    const role = Array.isArray(resRole.data) && resRole.data[0]?.role ? resRole.data[0].role : 'user';
    return res.status(200).json({ role, schemaApplied: true });
  }

  if (req.method === 'POST' && action === 'support-ticket') {
    try {
      const body = await readJsonBody(req);
      const subject = String(body?.subject || '').trim().slice(0, 160);
      const message = String(body?.message || '').trim().slice(0, 2000);
      const category = String(body?.category || 'general').trim().slice(0, 40);
      if (!subject || !message) {
        return res.status(400).json({ error: 'Subject and message are required.' });
      }
      const insert = await supabaseRest(env, 'support_tickets', {
        method: 'POST',
        bearer: caller.token,
        headers: { Prefer: 'return=representation' },
        body: {
          user_id: caller.user.id,
          contact_name: caller.user.user_metadata?.full_name || caller.user.email || 'SpendWise User',
          contact_email: caller.user.email || '',
          category,
          subject,
          message
        }
      });
      if (!insert.ok) {
        return res.status(503).json({ error: 'Support ticket storage unavailable until database migration is applied.' });
      }
      return res.status(201).json({ ticket: Array.isArray(insert.data) ? insert.data[0] : insert.data });
    } catch {
      return res.status(400).json({ error: 'Invalid request body.' });
    }
  }

  if (req.method === 'POST' && action === 'request-deletion') {
    // Delete user-owned rows in spendwise_user_data / mark deletion, and if service role is configured allow immediate deletion when confirmed
    try {
      const body = await readJsonBody(req);
      if (body?.confirmEmail !== caller.user.email) {
        return res.status(400).json({ error: 'Confirmation email does not match the signed-in account.' });
      }

      if (env.serviceRoleKey) {
        // Hard delete user via Supabase Auth Admin API (cascades to all user_id FK tables)
        const delRes = await fetch(`${env.supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(caller.user.id)}`, {
          method: 'DELETE',
          headers: {
            apikey: env.serviceRoleKey,
            Authorization: `Bearer ${env.serviceRoleKey}`
          }
        });
        if (!delRes.ok) {
          const errText = await delRes.text();
          return res.status(500).json({ error: `Could not delete auth account: ${errText}` });
        }
        return res.status(200).json({ deleted: true, mode: 'immediate' });
      }

      // Without service-role key, clear SpendWise user data via user JWT & mark deletion RPC if present
      await supabaseRest(env, `spendwise_user_data?user_id=eq.${encodeURIComponent(caller.user.id)}`, {
        method: 'DELETE',
        bearer: caller.token
      });
      await supabaseRest(env, 'rpc/spendwise_request_account_deletion', {
        method: 'POST',
        bearer: caller.token,
        body: {}
      });
      return res.status(200).json({
        deleted: false,
        dataCleared: true,
        mode: 'pending_auth_removal',
        message: 'Your SpendWise financial records were deleted. Configure SUPABASE_SERVICE_ROLE_KEY for instant Auth account removal, or contact support.'
      });
    } catch {
      return res.status(400).json({ error: 'Invalid deletion request.' });
    }
  }

  return res.status(404).json({ error: 'Unknown account action.' });
};

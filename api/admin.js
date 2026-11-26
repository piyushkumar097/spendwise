const { checkRateLimit, getClientIp, getRuntimeEnv, readJsonBody, supabaseRest, verifyCallerJwt } = require('./_lib/common');

const ALL_ADMIN_ROLES = ['super_admin', 'admin', 'support_agent', 'analyst'];

async function getCallerRole(env, userId) {
  const res = await supabaseRest(
    env,
    `user_roles?user_id=eq.${encodeURIComponent(userId)}&select=role`,
    { useServiceRole: true }
  );
  if (!res.ok) return { role: null, error: res.data };
  const row = Array.isArray(res.data) ? res.data[0] : null;
  return { role: row?.role || 'user', error: null };
}

async function logAudit(env, actorId, actorRole, action, targetType, targetId, previousValue, newValue, metadata = {}) {
  await supabaseRest(env, 'admin_audit_logs', {
    method: 'POST',
    useServiceRole: true,
    body: {
      actor_id: actorId,
      actor_role: actorRole,
      action,
      target_type: targetType,
      target_id: targetId ? String(targetId) : null,
      previous_value: previousValue ?? null,
      new_value: newValue ?? null,
      metadata
    }
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const ip = getClientIp(req);
  if (!checkRateLimit(`admin:${ip}`, 60, 60000)) {
    return res.status(429).json({ error: 'Rate limit exceeded.' });
  }

  const env = getRuntimeEnv();
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return res.status(503).json({ setupRequired: true, error: 'Supabase configuration is missing.' });
  }

  const caller = await verifyCallerJwt(req, env);
  if (!caller) {
    return res.status(401).json({ error: 'Unauthorized: valid session required.' });
  }

  if (!env.serviceRoleKey) {
    return res.status(503).json({
      setupRequired: true,
      missingKey: 'SUPABASE_SERVICE_ROLE_KEY',
      error: 'Server-side admin operations require SUPABASE_SERVICE_ROLE_KEY (server-only env var) and the SaaS database migration.'
    });
  }

  const { role, error: roleError } = await getCallerRole(env, caller.user.id);
  if (roleError) {
    return res.status(503).json({
      setupRequired: true,
      missingMigration: '20261127000000_spendwise_saas_platform.sql',
      error: 'Admin RBAC tables are not yet applied in Supabase.'
    });
  }

  if (!ALL_ADMIN_ROLES.includes(role)) {
    return res.status(403).json({ error: 'Forbidden: administrative permissions required.', currentRole: role });
  }

  const action = String(req.query?.action || 'overview');

  try {
    if (req.method === 'GET' && action === 'overview') {
      if (!['super_admin', 'admin', 'analyst'].includes(role)) {
        return res.status(403).json({ error: 'Forbidden for your role.' });
      }
      const [profilesRes, txRes, legacyRes, auditRes, errRes, authUsersRes] = await Promise.all([
        supabaseRest(env, 'profiles?select=user_id,status,created_at,last_seen_at', { useServiceRole: true }),
        supabaseRest(env, 'transactions?deleted_at=is.null&select=type,amount,currency,created_at', { useServiceRole: true }),
        supabaseRest(env, 'spendwise_user_data?select=user_id,updated_at', { useServiceRole: true }),
        supabaseRest(env, 'admin_audit_logs?order=created_at.desc&limit=10', { useServiceRole: true }),
        supabaseRest(env, 'error_logs?order=created_at.desc&limit=25', { useServiceRole: true }),
        fetch(`${env.supabaseUrl}/auth/v1/admin/users?page=1&per_page=100`, {
          headers: { apikey: env.serviceRoleKey, Authorization: `Bearer ${env.serviceRoleKey}` }
        })
      ]);

      const profiles = Array.isArray(profilesRes.data) ? profilesRes.data : [];
      const txs = Array.isArray(txRes.data) ? txRes.data : [];
      const legacyRows = Array.isArray(legacyRes.data) ? legacyRes.data : [];
      const authPayload = authUsersRes.ok ? await authUsersRes.json() : { users: [] };
      const authUsers = Array.isArray(authPayload.users) ? authPayload.users : [];

      const now = Date.now();
      const dayAgo = now - 86400000;
      const monthAgo = now - 30 * 86400000;

      const verifiedCount = authUsers.filter((u) => Boolean(u.email_confirmed_at)).length;
      const dau = authUsers.filter((u) => u.last_sign_in_at && new Date(u.last_sign_in_at).getTime() >= dayAgo).length;
      const mau = authUsers.filter((u) => u.last_sign_in_at && new Date(u.last_sign_in_at).getTime() >= monthAgo).length;

      // Aggregate transaction volume by currency (strictly non-individual totals)
      const volumeByCurrency = {};
      for (const tx of txs) {
        const cur = tx.currency || 'INR';
        if (!volumeByCurrency[cur]) volumeByCurrency[cur] = { income: 0, expense: 0, count: 0 };
        volumeByCurrency[cur].count += 1;
        if (tx.type === 'income') volumeByCurrency[cur].income += Number(tx.amount) || 0;
        else volumeByCurrency[cur].expense += Number(tx.amount) || 0;
      }

      return res.status(200).json({
        role,
        metrics: {
          totalUsers: Math.max(authUsers.length, profiles.length),
          activeUsers: profiles.filter((p) => p.status === 'active').length || authUsers.length,
          verifiedUsers: verifiedCount,
          suspendedUsers: profiles.filter((p) => p.status === 'suspended').length,
          disabledUsers: profiles.filter((p) => p.status === 'disabled' || p.status === 'pending_deletion').length,
          dau,
          mau,
          legacyWorkspaces: legacyRows.length,
          totalTransactions: txs.length,
          volumeByCurrency,
          errorCount24h: Array.isArray(errRes.data)
            ? errRes.data.filter((e) => new Date(e.created_at).getTime() >= dayAgo).length
            : 0
        },
        recentAuditLogs: Array.isArray(auditRes.data) ? auditRes.data : [],
        recentErrors: Array.isArray(errRes.data) ? errRes.data : [],
        registrations: authUsers.map((u) => ({ createdAt: u.created_at, lastSignIn: u.last_sign_in_at }))
      });
    }

    if (req.method === 'GET' && action === 'users') {
      if (!['super_admin', 'admin', 'support_agent'].includes(role)) {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      const [authRes, profilesRes, rolesRes, ticketsRes] = await Promise.all([
        fetch(`${env.supabaseUrl}/auth/v1/admin/users?page=1&per_page=100`, {
          headers: { apikey: env.serviceRoleKey, Authorization: `Bearer ${env.serviceRoleKey}` }
        }),
        supabaseRest(env, 'profiles?select=user_id,full_name,status,country,preferred_currency,student_mode,onboarding_completed,created_at,last_seen_at', { useServiceRole: true }),
        supabaseRest(env, 'user_roles?select=user_id,role', { useServiceRole: true }),
        supabaseRest(env, 'support_tickets?select=id,user_id,status,subject,created_at&order=created_at.desc', { useServiceRole: true })
      ]);

      const authPayload = authRes.ok ? await authRes.json() : { users: [] };
      const profilesMap = new Map((Array.isArray(profilesRes.data) ? profilesRes.data : []).map((p) => [p.user_id, p]));
      const rolesMap = new Map((Array.isArray(rolesRes.data) ? rolesRes.data : []).map((r) => [r.user_id, r.role]));
      const tickets = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];

      // Explicitly project safe metadata only — NEVER expose tokens, secrets, or personal financial ledgers
      const users = (authPayload.users || []).map((u) => {
        const prof = profilesMap.get(u.id);
        return {
          id: u.id,
          email: u.email,
          fullName: prof?.full_name || u.user_metadata?.full_name || u.user_metadata?.name || '—',
          verified: Boolean(u.email_confirmed_at),
          status: prof?.status || (u.banned_until ? 'suspended' : 'active'),
          role: rolesMap.get(u.id) || 'user',
          country: prof?.country || 'IN',
          currency: prof?.preferred_currency || 'INR',
          onboardingCompleted: Boolean(prof?.onboarding_completed),
          createdAt: u.created_at,
          lastSignInAt: u.last_sign_in_at || prof?.last_seen_at || null,
          ticketCount: tickets.filter((t) => t.user_id === u.id).length
        };
      });

      return res.status(200).json({ users, tickets });
    }

    if (req.method === 'POST' && action === 'update-role') {
      if (role !== 'super_admin') {
        return res.status(403).json({ error: 'Only a Super Admin can modify user roles.' });
      }
      const body = await readJsonBody(req);
      const targetUserId = String(body?.targetUserId || '');
      const nextRole = String(body?.role || '');
      if (!targetUserId || !['super_admin', 'admin', 'support_agent', 'analyst', 'user'].includes(nextRole)) {
        return res.status(400).json({ error: 'Valid targetUserId and role are required.' });
      }
      if (targetUserId === caller.user.id && nextRole !== 'super_admin') {
        return res.status(400).json({ error: 'Cannot demote your own active Super Admin account.' });
      }

      const prevRes = await supabaseRest(env, `user_roles?user_id=eq.${encodeURIComponent(targetUserId)}&select=role`, { useServiceRole: true });
      const prevRole = Array.isArray(prevRes.data) && prevRes.data[0]?.role ? prevRes.data[0].role : 'user';

      const upsertRes = await supabaseRest(env, 'user_roles?on_conflict=user_id', {
        method: 'POST',
        useServiceRole: true,
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: { user_id: targetUserId, role: nextRole, assigned_by: caller.user.id }
      });
      if (!upsertRes.ok) {
        return res.status(500).json({ error: 'Failed to update user role in Supabase.' });
      }

      await logAudit(env, caller.user.id, role, 'role.updated', 'user', targetUserId, { role: prevRole }, { role: nextRole });
      return res.status(200).json({ ok: true, role: nextRole });
    }

    if (req.method === 'POST' && action === 'update-status') {
      if (!['super_admin', 'admin'].includes(role)) {
        return res.status(403).json({ error: 'Admin role required to change user status.' });
      }
      const body = await readJsonBody(req);
      const targetUserId = String(body?.targetUserId || '');
      const nextStatus = String(body?.status || '');
      if (!targetUserId || !['active', 'suspended', 'disabled'].includes(nextStatus)) {
        return res.status(400).json({ error: 'Valid targetUserId and status required.' });
      }
      if (targetUserId === caller.user.id) {
        return res.status(400).json({ error: 'Cannot suspend or disable your own account.' });
      }

      const prevRes = await supabaseRest(env, `profiles?user_id=eq.${encodeURIComponent(targetUserId)}&select=status`, { useServiceRole: true });
      const prevStatus = Array.isArray(prevRes.data) && prevRes.data[0]?.status ? prevRes.data[0].status : 'active';

      const statusRes = await supabaseRest(env, `profiles?user_id=eq.${encodeURIComponent(targetUserId)}`, {
        method: 'PATCH',
        useServiceRole: true,
        body: { status: nextStatus }
      });
      if (!statusRes.ok) {
        return res.status(500).json({ error: 'Failed to update user profile status.' });
      }

      // Enforce suspension at Supabase Auth level too via ban_duration
      await fetch(`${env.supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(targetUserId)}`, {
        method: 'PUT',
        headers: {
          apikey: env.serviceRoleKey,
          Authorization: `Bearer ${env.serviceRoleKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ban_duration: nextStatus === 'active' ? 'none' : '876000h'
        })
      });

      await logAudit(env, caller.user.id, role, 'user.status_updated', 'user', targetUserId, { status: prevStatus }, { status: nextStatus });
      return res.status(200).json({ ok: true, status: nextStatus });
    }

    if (req.method === 'POST' && action === 'delete-user') {
      if (role !== 'super_admin') {
        return res.status(403).json({ error: 'Only a Super Admin can permanently delete accounts.' });
      }
      const body = await readJsonBody(req);
      const targetUserId = String(body?.targetUserId || '');
      if (!targetUserId || targetUserId === caller.user.id) {
        return res.status(400).json({ error: 'Invalid target user for deletion.' });
      }

      const delRes = await fetch(`${env.supabaseUrl}/auth/v1/admin/users/${encodeURIComponent(targetUserId)}`, {
        method: 'DELETE',
        headers: {
          apikey: env.serviceRoleKey,
          Authorization: `Bearer ${env.serviceRoleKey}`
        }
      });
      if (!delRes.ok) {
        return res.status(500).json({ error: 'Failed to delete user from Supabase Auth.' });
      }
      await logAudit(env, caller.user.id, role, 'user.deleted', 'user', targetUserId, { existed: true }, { deleted: true });
      return res.status(200).json({ ok: true, deleted: true });
    }

    if (req.method === 'GET' && action === 'audit-logs') {
      if (!['super_admin', 'admin', 'analyst'].includes(role)) {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      const logsRes = await supabaseRest(env, 'admin_audit_logs?order=created_at.desc&limit=100', { useServiceRole: true });
      return res.status(200).json({ logs: Array.isArray(logsRes.data) ? logsRes.data : [] });
    }

    if (req.method === 'POST' && action === 'update-settings') {
      if (!['super_admin', 'admin'].includes(role)) {
        return res.status(403).json({ error: 'Admin role required to update platform settings.' });
      }
      const body = await readJsonBody(req);
      const prevRes = await supabaseRest(env, 'system_settings?id=eq.global', { useServiceRole: true });
      const prev = Array.isArray(prevRes.data) ? prevRes.data[0] : {};

      const patch = {
        site_name: String(body?.siteName || 'SpendWise').slice(0, 80),
        site_description: String(body?.siteDescription || '').slice(0, 300),
        support_email: String(body?.supportEmail || 'support@spendwise.app').slice(0, 120),
        maintenance_mode: Boolean(body?.maintenanceMode),
        registration_enabled: body?.registrationEnabled !== false,
        default_currency: ['INR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'].includes(body?.defaultCurrency)
          ? body.defaultCurrency
          : 'INR',
        default_theme: body?.defaultTheme === 'dark' ? 'dark' : 'light',
        announcement: body?.announcement || { enabled: false, title: '', message: '', variant: 'info' },
        feature_flags: body?.features || {},
        updated_by: caller.user.id,
        updated_at: new Date().toISOString()
      };

      const saveSettingsRes = await supabaseRest(env, 'system_settings?id=eq.global', {
        method: 'PATCH',
        useServiceRole: true,
        body: patch
      });
      if (!saveSettingsRes.ok) {
        return res.status(500).json({ error: 'Failed to save platform settings in Supabase.' });
      }

      await logAudit(env, caller.user.id, role, 'system_settings.updated', 'system_settings', 'global', prev, patch);
      return res.status(200).json({ ok: true });
    }

    if (req.method === 'POST' && action === 'update-ticket') {
      if (!['super_admin', 'admin', 'support_agent'].includes(role)) {
        return res.status(403).json({ error: 'Forbidden.' });
      }
      const body = await readJsonBody(req);
      const ticketId = String(body?.ticketId || '');
      const status = String(body?.status || '');
      if (!ticketId || !['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
        return res.status(400).json({ error: 'Valid ticketId and status required.' });
      }
      const ticketRes = await supabaseRest(env, `support_tickets?id=eq.${encodeURIComponent(ticketId)}`, {
        method: 'PATCH',
        useServiceRole: true,
        body: { status, assigned_to: caller.user.id }
      });
      if (!ticketRes.ok) {
        return res.status(500).json({ error: 'Failed to update support ticket status.' });
      }
      await logAudit(env, caller.user.id, role, 'support_ticket.updated', 'support_ticket', ticketId, null, { status });
      return res.status(200).json({ ok: true });
    }

    return res.status(404).json({ error: 'Unknown admin action.' });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Admin API failure.' });
  }
};

const { getRuntimeEnv, supabaseRest } = require('./_lib/common');

const FALLBACK_PUBLIC_SETTINGS = {
  siteName: 'SpendWise',
  siteDescription: 'Personal finance, budgeting, and spending intelligence built for real-world financial clarity.',
  supportEmail: 'support@spendwise.app',
  maintenanceMode: false,
  registrationEnabled: true,
  defaultCurrency: 'INR',
  defaultTheme: 'light',
  announcement: { enabled: false, title: '', message: '', variant: 'info' },
  features: {
    googleAuth: true,
    receiptUploads: true,
    recurringAutomation: true,
    csvImport: true,
    subscriptionsPreview: true
  },
  legalVersions: {
    terms: '2.0.0',
    privacy: '2.0.0',
    cookies: '2.0.0',
    lastUpdated: '2026-11-27'
  }
};

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const env = getRuntimeEnv();
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    return res.status(200).json({ source: 'defaults', settings: FALLBACK_PUBLIC_SETTINGS });
  }

  try {
    const result = await supabaseRest(env, 'system_settings?id=eq.global&select=site_name,site_description,support_email,maintenance_mode,registration_enabled,default_currency,default_theme,announcement,feature_flags,updated_at');
    if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
      const row = result.data[0];
      return res.status(200).json({
        source: 'database',
        settings: {
          siteName: row.site_name || FALLBACK_PUBLIC_SETTINGS.siteName,
          siteDescription: row.site_description || FALLBACK_PUBLIC_SETTINGS.siteDescription,
          supportEmail: row.support_email || FALLBACK_PUBLIC_SETTINGS.supportEmail,
          maintenanceMode: Boolean(row.maintenance_mode),
          registrationEnabled: row.registration_enabled !== false,
          defaultCurrency: row.default_currency || 'INR',
          defaultTheme: row.default_theme === 'dark' ? 'dark' : 'light',
          announcement: row.announcement || FALLBACK_PUBLIC_SETTINGS.announcement,
          features: { ...FALLBACK_PUBLIC_SETTINGS.features, ...(row.feature_flags || {}) },
          legalVersions: FALLBACK_PUBLIC_SETTINGS.legalVersions
        }
      });
    }
  } catch {
    // Fall back cleanly if optional migration has not been applied yet
  }

  return res.status(200).json({ source: 'defaults', settings: FALLBACK_PUBLIC_SETTINGS });
};

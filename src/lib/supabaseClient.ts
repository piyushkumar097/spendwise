import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedConfig: { url: string; anonKey: string } | null = null;
let rememberSessionFlag = true;

export function setRememberDevice(remember: boolean) {
  rememberSessionFlag = remember;
}

const sessionStorageAdapter = {
  getItem(key: string) {
    return window.localStorage.getItem(key) || window.sessionStorage.getItem(key);
  },
  setItem(key: string, value: string) {
    if (rememberSessionFlag) {
      window.localStorage.setItem(key, value);
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, value);
      window.localStorage.removeItem(key);
    }
  },
  removeItem(key: string) {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  }
};

export async function fetchSupabasePublicConfig(): Promise<{ url: string; anonKey: string }> {
  if (cachedConfig) return cachedConfig;

  const response = await fetch('/api/config', { cache: 'no-store' });
  let payload: any = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Could not parse configuration response from /api/config.');
  }

  if (!response.ok || !payload?.url || !payload?.anonKey) {
    throw new Error(payload?.error || 'Supabase browser configuration is missing or invalid.');
  }

  cachedConfig = { url: payload.url, anonKey: payload.anonKey };
  return cachedConfig;
}

export async function getSupabaseClient(): Promise<SupabaseClient> {
  if (cachedClient) return cachedClient;
  const config = await fetchSupabasePublicConfig();
  cachedClient = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
      storage: sessionStorageAdapter
    }
  });
  return cachedClient;
}

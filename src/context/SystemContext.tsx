import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_PUBLIC_SETTINGS } from '../lib/constants';
import type { PublicSystemSettings } from '../types/finance';

interface SystemContextValue {
  settings: PublicSystemSettings;
  loading: boolean;
  refreshSettings: () => Promise<void>;
}

const SystemContext = createContext<SystemContextValue>({
  settings: DEFAULT_PUBLIC_SETTINGS,
  loading: false,
  refreshSettings: async () => {}
});

export function SystemProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<PublicSystemSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/public-config', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data?.settings) {
          setSettings({ ...DEFAULT_PUBLIC_SETTINGS, ...data.settings });
        }
      }
    } catch {
      // keep safe defaults
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  return (
    <SystemContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </SystemContext.Provider>
  );
}

export function useSystemSettings() {
  return useContext(SystemContext);
}

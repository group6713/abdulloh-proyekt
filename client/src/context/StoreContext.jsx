import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const StoreCtx = createContext(null);

const FALLBACK_SETTINGS = {
  phone: '',
  telegram: '',
  instagram: '',
  address: '',
  mapUrl: '',
  mapEmbed: '',
  workingHours: [],
  aboutTitle: 'Biz haqimizda',
  aboutText: '',
  heroImage: '',
  deliveryNote: '',
};

// Shop-wide data used by many pages: contact settings and categories
export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS);
  const [categories, setCategories] = useState([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const [s, c] = await Promise.allSettled([api('/settings'), api('/categories')]);
    if (s.status === 'fulfilled') setSettings({ ...FALLBACK_SETTINGS, ...s.value });
    if (c.status === 'fulfilled') setCategories(c.value);
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ settings, categories, loaded, refresh, setSettings }),
    [settings, categories, loaded, refresh]
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => useContext(StoreCtx);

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

  const categoryLookup = useMemo(() => {
    const map = new Map();
    for (const cat of categories) {
      const entry = { category: cat, parent: null };
      map.set(cat.slug, entry);
      map.set(cat.name, entry);
      for (const sub of cat.subcategories || []) {
        const subEntry = { category: sub, parent: cat };
        map.set(sub.slug, subEntry);
        map.set(sub.name, subEntry);
      }
    }
    return map;
  }, [categories]);

  const findCategory = useCallback((slugOrName) => (slugOrName ? categoryLookup.get(slugOrName) || null : null), [categoryLookup]);

  const value = useMemo(
    () => ({ settings, categories, loaded, refresh, setSettings, findCategory }),
    [settings, categories, loaded, refresh, findCategory]
  );
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => useContext(StoreCtx);

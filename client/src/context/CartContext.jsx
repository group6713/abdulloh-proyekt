import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const CartCtx = createContext(null);
const KEY = 'cds_cart_v1';
const MAX_QTY = 9999;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw)
      ? raw.filter((i) => i && i.productId && Number.isInteger(i.quantity) && i.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);

  // Persist on every change
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage full or disabled */
    }
  }, [items]);

  // Keep several open tabs in sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY) setItems(load());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const add = useCallback((product, quantity = 1) => {
    setItems((prev) => {
      const id = product._id;
      const existing = prev.find((i) => i.productId === id);
      if (existing) {
        return prev.map((i) =>
          i.productId === id ? { ...i, quantity: Math.min(MAX_QTY, i.quantity + quantity) } : i
        );
      }
      return [
        ...prev,
        {
          productId: id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          unit: product.unit || 'dona',
          image: product.images?.[0]?.url || product.image || '',
          quantity: Math.min(MAX_QTY, quantity),
        },
      ];
    });
  }, []);

  const setQuantity = useCallback((productId, quantity) => {
    const q = Math.max(1, Math.min(MAX_QTY, Math.floor(Number(quantity) || 1)));
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: q } : i)));
  }, []);

  const remove = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  /**
   * Re-check prices and availability with the server.
   * Returns { removed: [names], changed: bool }.
   */
  const sync = useCallback(async () => {
    const current = load();
    if (!current.length) return { removed: [], changed: false };
    const fresh = await api('/products/lookup', { method: 'POST', body: { ids: current.map((i) => i.productId) } });
    const map = new Map(fresh.map((p) => [p._id, p]));
    const removed = [];
    let changed = false;
    const next = [];
    for (const item of current) {
      const p = map.get(item.productId);
      if (!p || !p.inStock) {
        removed.push(item.name);
        continue;
      }
      if (p.price !== item.price || p.name !== item.name || p.image !== item.image) changed = true;
      next.push({ ...item, name: p.name, slug: p.slug, price: p.price, unit: p.unit, image: p.image });
    }
    setItems(next);
    return { removed, changed };
  }, []);

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.quantity, 0);
    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
    return { items, count, total, add, setQuantity, remove, clear, sync };
  }, [items, add, setQuantity, remove, clear, sync]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { MAX_QTY, maxAvailable } from '../lib/stock.js';

const CartCtx = createContext(null);
const KEY = 'cds_cart_v1';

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

// Cart items keep the last known `stock` (null = not tracked)
const itemMax = (i) => maxAvailable({ stock: i.stock ?? null, inStock: true });

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  // Latest items, so add() can answer synchronously whether it fit
  const itemsRef = useRef(items);
  itemsRef.current = items;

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

  /** Quantity of a product already in the cart. */
  const quantityOf = useCallback((productId) => itemsRef.current.find((i) => i.productId === productId)?.quantity || 0, []);

  /**
   * Add `quantity` units. Nothing is added if cart + quantity would exceed the stock.
   * Returns { ok: true } or { ok: false, max, inCart, canAdd }.
   */
  const add = useCallback((product, quantity = 1) => {
    const id = product._id;
    const q = Math.floor(Number(quantity) || 0);
    const max = maxAvailable(product);
    const inCart = itemsRef.current.find((i) => i.productId === id)?.quantity || 0;
    if (q < 1 || max <= 0 || inCart + q > max) {
      return { ok: false, max, inCart, canAdd: Math.max(0, max - inCart) };
    }
    const stock = product.stock ?? null;
    const next = itemsRef.current.some((i) => i.productId === id)
      ? itemsRef.current.map((i) => (i.productId === id ? { ...i, quantity: inCart + q, stock } : i))
      : [
          ...itemsRef.current,
          {
            productId: id,
            slug: product.slug,
            name: product.name,
            price: product.price,
            unit: product.unit || 'dona',
            image: product.images?.[0]?.url || product.image || '',
            stock,
            quantity: q,
          },
        ];
    itemsRef.current = next;
    setItems(next);
    return { ok: true, max, inCart: inCart + q };
  }, []);

  /** Set quantity, clamped to 1..stock. Returns the quantity actually set. */
  const setQuantity = useCallback((productId, quantity) => {
    const item = itemsRef.current.find((i) => i.productId === productId);
    if (!item) return 0;
    const max = Math.max(1, itemMax(item));
    const q = Math.max(1, Math.min(max, MAX_QTY, Math.floor(Number(quantity) || 1)));
    const next = itemsRef.current.map((i) => (i.productId === productId ? { ...i, quantity: q } : i));
    itemsRef.current = next;
    setItems(next);
    return q;
  }, []);

  const remove = useCallback((productId) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  /**
   * Re-check prices, availability and stock with the server.
   * Returns { removed: [names], reduced: [{ name, quantity }], changed: bool }.
   */
  const sync = useCallback(async () => {
    const current = load();
    if (!current.length) return { removed: [], reduced: [], changed: false };
    const fresh = await api('/products/lookup', { method: 'POST', body: { ids: current.map((i) => i.productId) } });
    const map = new Map(fresh.map((p) => [p._id, p]));
    const removed = [];
    const reduced = [];
    let changed = false;
    const next = [];
    for (const item of current) {
      const p = map.get(item.productId);
      const max = maxAvailable(p);
      if (!p || max <= 0) {
        removed.push(item.name);
        continue;
      }
      if (p.price !== item.price || p.name !== item.name || p.image !== item.image) changed = true;
      let quantity = item.quantity;
      if (quantity > max) {
        quantity = max;
        reduced.push({ name: p.name, quantity: max });
      }
      next.push({ ...item, name: p.name, slug: p.slug, price: p.price, unit: p.unit, image: p.image, stock: p.stock ?? null, quantity });
    }
    itemsRef.current = next;
    setItems(next);
    return { removed, reduced, changed };
  }, []);

  const value = useMemo(() => {
    const count = items.reduce((s, i) => s + i.quantity, 0);
    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
    return { items, count, total, add, setQuantity, quantityOf, remove, clear, sync };
  }, [items, add, setQuantity, quantityOf, remove, clear, sync]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);

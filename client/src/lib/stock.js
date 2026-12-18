// Product.stock: number of units in the warehouse; null = not tracked
// (then only the inStock flag decides availability).
export const MAX_QTY = 9999;

export const isTracked = (p) => p && p.stock !== null && p.stock !== undefined;

/** Largest quantity a customer may have of this product in total. */
export function maxAvailable(p) {
  if (!p) return 0;
  if (isTracked(p)) return Math.max(0, Math.min(MAX_QTY, Math.floor(Number(p.stock) || 0)));
  return p.inStock === false ? 0 : MAX_QTY;
}

export const isSoldOut = (p) => !p || p.inStock === false || maxAvailable(p) <= 0;

export const stockLeftMessage = (n) => `Omborda faqat ${n} ta qolgan`;

/** Text explaining why cart.add() refused; null when it succeeded. */
export function cartLimitMessage(result, unit = 'dona') {
  if (result.ok) return null;
  if (result.max <= 0) return 'Bu mahsulot tugagan';
  if (result.inCart > 0) {
    return result.canAdd > 0
      ? `Savatda allaqachon ${result.inCart} ${unit} bor. ${stockLeftMessage(result.max)} — yana ko‘pi bilan ${result.canAdd} ${unit} qo‘shish mumkin`
      : `Savatda allaqachon ${result.inCart} ${unit} bor — bu ombordagi barcha qoldiq (${result.max} ta)`;
  }
  return stockLeftMessage(result.max);
}

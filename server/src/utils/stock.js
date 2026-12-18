import Product from '../models/Product.js';
import { HttpError } from './http.js';

// stock === null/undefined means the quantity is not tracked for that product
export const isTracked = (p) => p && p.stock !== null && p.stock !== undefined;

export const notEnoughMessage = (name, available) =>
  `${name} mahsulotidan omborda yetarli emas. Mavjud: ${Math.max(0, available || 0)} ta`;

/**
 * Atomically take `quantity` units of one product.
 * The filter `stock >= quantity` makes MongoDB refuse the update when there is
 * not enough, so stock can never go below 0 even with simultaneous orders.
 * inStock is recomputed in the same atomic update (0 left -> inStock: false).
 */
function takeOne(productId, quantity) {
  return Product.findOneAndUpdate(
    { _id: productId, stock: { $gte: quantity } },
    [
      {
        $set: {
          stock: { $subtract: ['$stock', quantity] },
          inStock: { $gt: [{ $subtract: ['$stock', quantity] }, 0] },
        },
      },
    ],
    { new: true }
  ).lean();
}

function giveBackOne(productId, quantity) {
  return Product.updateOne(
    { _id: productId, stock: { $ne: null } },
    [
      {
        $set: {
          stock: { $add: ['$stock', quantity] },
          inStock: { $gt: [{ $add: ['$stock', quantity] }, 0] },
        },
      },
    ]
  );
}

/**
 * Reserve stock for several items: [{ product: id, name, quantity }].
 * All-or-nothing: if any item can't be taken, everything already taken is put
 * back and a 400 error is thrown. Returns the list of items actually taken
 * (only tracked products), which can later be passed to releaseStock().
 */
export async function reserveStock(items) {
  const ids = items.map((i) => i.product);
  const products = await Product.find({ _id: { $in: ids } }).select('name stock inStock').lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  // 1) Check everything first — nothing is changed if any item is short
  for (const it of items) {
    const p = byId.get(String(it.product));
    if (!p) throw new HttpError(409, 'Savatdagi ba’zi mahsulotlar endi sotuvda yo‘q. Savatni yangilang');
    if (!Number.isInteger(it.quantity) || it.quantity <= 0) throw new HttpError(400, 'Mahsulot miqdori noto‘g‘ri');
    if (isTracked(p)) {
      if (it.quantity > p.stock) throw new HttpError(400, notEnoughMessage(p.name, p.stock));
    } else if (!p.inStock) {
      throw new HttpError(400, notEnoughMessage(p.name, 0));
    }
  }

  // 2) Take atomically; roll back on the first failure (another order may
  //    have taken the last units between the check and this step)
  const taken = [];
  for (const it of items) {
    const p = byId.get(String(it.product));
    if (!isTracked(p)) continue;
    const updated = await takeOne(it.product, it.quantity);
    if (!updated) {
      await releaseStock(taken);
      const fresh = await Product.findById(it.product).select('stock').lean();
      throw new HttpError(400, notEnoughMessage(p.name, fresh?.stock ?? 0));
    }
    taken.push({ product: it.product, quantity: it.quantity });
  }
  return taken;
}

export async function releaseStock(items) {
  for (const it of items) {
    try {
      await giveBackOne(it.product, it.quantity);
    } catch (e) {
      console.error('Ombor qoldig‘ini qaytarishda xato:', it.product, e.message);
    }
  }
}

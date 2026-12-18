import { Router } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import { nextOrderNumber } from '../models/Counter.js';
import { requireAdmin } from '../middleware/auth.js';
import { asyncHandler, HttpError, str, escapeRegex } from '../utils/http.js';
import { notifyNewOrder } from '../utils/telegram.js';
import { reserveStock, releaseStock, notEnoughMessage } from '../utils/stock.js';

const router = Router();

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Juda ko‘p so‘rov. Birozdan so‘ng qayta urinib ko‘ring' },
});

// Accepts "+998 90 123-45-67", "998901234567", "901234567" -> "+998901234567"
export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  let local = null;
  if (digits.length === 12 && digits.startsWith('998')) local = digits.slice(3);
  else if (digits.length === 9) local = digits;
  if (!local || !/^(20|33|50|55|61|62|65|66|67|69|70|71|72|73|74|75|76|77|78|79|88|90|91|93|94|95|97|98|99)\d{7}$/.test(local)) {
    return null;
  }
  return `+998${local}`;
}

function parseCustomer(c = {}) {
  const errors = {};
  const fullName = str(c.fullName, 120);
  if (fullName.split(/\s+/).filter(Boolean).length < 2 || fullName.length < 4) {
    errors.fullName = 'Ism va familiyani to‘liq kiriting';
  }
  const phone = normalizePhone(c.phone);
  if (!phone) errors.phone = 'Telefon raqam noto‘g‘ri. Masalan: +998 90 123 45 67';

  let age;
  if (c.age !== undefined && c.age !== null && String(c.age).trim() !== '') {
    age = Number(c.age);
    if (!Number.isInteger(age) || age < 14 || age > 110) errors.age = 'Yosh 14 dan 110 gacha bo‘lishi kerak';
  }
  const region = str(c.region, 100);
  if (!region) errors.region = 'Viloyat yoki shaharni tanlang';
  const address = str(c.address, 300);
  if (address.length < 3) errors.address = 'Yetkazib berish manzilini kiriting';
  const street = str(c.street, 300);
  if (street.length < 3) errors.street = 'Mahalla, ko‘cha va uy raqamini kiriting';
  const notes = str(c.notes, 1000);

  return { errors, data: { fullName, phone, age, region, address, street, notes } };
}

// ---------- Public: place an order ----------
router.post(
  '/',
  orderLimiter,
  asyncHandler(async (req, res) => {
    // Honeypot field — real users never fill it
    if (req.body?.website) throw new HttpError(400, 'So‘rov rad etildi');

    const { errors, data: customer } = parseCustomer(req.body?.customer);
    if (Object.keys(errors).length) throw new HttpError(400, Object.values(errors)[0], errors);

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!rawItems.length) throw new HttpError(400, 'Savat bo‘sh');
    if (rawItems.length > 100) throw new HttpError(400, 'Savatda mahsulotlar soni juda ko‘p');

    // Merge duplicates; only id + quantity are taken from the client
    const qty = new Map();
    for (const it of rawItems) {
      const id = String(it?.productId || '');
      const q = Number(it?.quantity);
      if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Savatdagi mahsulot noto‘g‘ri');
      if (!Number.isInteger(q) || q < 1 || q > 10000) throw new HttpError(400, 'Mahsulot miqdori noto‘g‘ri');
      qty.set(id, (qty.get(id) || 0) + q);
    }

    const products = await Product.find({ _id: { $in: [...qty.keys()] }, isActive: true }).lean();
    const byId = new Map(products.map((p) => [String(p._id), p]));

    const items = [];
    for (const [id, quantity] of qty) {
      const p = byId.get(id);
      if (!p) throw new HttpError(409, 'Savatdagi ba’zi mahsulotlar endi sotuvda yo‘q. Savatni yangilang');
      if (p.stock !== null && p.stock !== undefined) {
        if (quantity > p.stock) throw new HttpError(400, notEnoughMessage(p.name, p.stock));
      } else if (!p.inStock) {
        throw new HttpError(400, notEnoughMessage(p.name, 0));
      }
      // Price always comes from the database, never from the browser
      items.push({
        product: p._id,
        name: p.name,
        slug: p.slug,
        image: p.images?.[0]?.url || '',
        unit: p.unit || 'dona',
        price: p.price,
        quantity,
        subtotal: p.price * quantity,
      });
    }

    const totalAmount = items.reduce((s, i) => s + i.subtotal, 0);
    const totalItems = items.reduce((s, i) => s + i.quantity, 0);

    // All-or-nothing, atomic stock decrement (throws 400 and rolls back if short)
    const reservedStock = await reserveStock(items);

    let order;
    try {
      order = await Order.create({
        orderNumber: await nextOrderNumber(),
        customer,
        items,
        totalItems,
        totalAmount,
        status: 'new',
        statusHistory: [{ status: 'new', at: new Date() }],
        reservedStock,
      });
    } catch (e) {
      await releaseStock(reservedStock);
      throw e;
    }

    notifyNewOrder(order).catch(() => {});

    res.status(201).json({
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      totalItems: order.totalItems,
      createdAt: order.createdAt,
      items: order.items.map((i) => ({ name: i.name, price: i.price, quantity: i.quantity, subtotal: i.subtotal })),
    });
  })
);

// ---------- Admin ----------
router.get(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const filter = {};
    if (ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;
    const q = str(req.query.q, 60);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      const digits = q.replace(/\D/g, '');
      filter.$or = [{ orderNumber: rx }, { 'customer.fullName': rx }];
      if (digits.length >= 3) filter.$or.push({ 'customer.phone': new RegExp(escapeRegex(digits)) });
    }

    const [items, total, grouped] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-statusHistory -adminNote')
        .lean(),
      Order.countDocuments(filter),
      Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ]);
    const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
    grouped.forEach((g) => {
      counts[g._id] = g.n;
    });
    counts.all = Object.values(counts).reduce((a, b) => a + b, 0);
    res.json({ items, total, page, pages: Math.ceil(total / limit), counts });
  })
);

router.get(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const order = await Order.findById(req.params.id).lean();
    if (!order) throw new HttpError(404, 'Buyurtma topilmadi');
    res.json(order);
  })
);

router.patch(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const order = await Order.findById(req.params.id);
    if (!order) throw new HttpError(404, 'Buyurtma topilmadi');

    const { status, adminNote } = req.body || {};
    if (status !== undefined) {
      if (!ORDER_STATUSES.includes(status)) throw new HttpError(400, 'Noto‘g‘ri holat');
      if (status !== order.status) {
        // Cancelling gives the units back to the warehouse; un-cancelling takes them again
        if (status === 'cancelled' && !order.stockReleased && order.reservedStock?.length) {
          await releaseStock(order.reservedStock);
          order.stockReleased = true;
        } else if (order.status === 'cancelled' && order.stockReleased) {
          const items = order.reservedStock.map((r) => ({
            product: r.product,
            name: order.items.find((i) => String(i.product) === String(r.product))?.name || 'Mahsulot',
            quantity: r.quantity,
          }));
          await reserveStock(items);
          order.stockReleased = false;
        }
        order.status = status;
        order.statusHistory.push({ status, at: new Date() });
      }
    }
    if (adminNote !== undefined) order.adminNote = str(adminNote, 2000);
    await order.save();
    res.json(order);
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) throw new HttpError(404, 'Buyurtma topilmadi');
    res.json({ message: 'Buyurtma o‘chirildi' });
  })
);

export default router;

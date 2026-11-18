import { Router } from 'express';
import PDFDocument from 'pdfkit';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { requireAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';
import { buildReportPdf } from '../utils/pdfReport.js';

const router = Router();

const MIN_WORST_SELLERS = 5;
const MAX_LIST_SIZE = 10;

const DAY_MS = 24 * 3600 * 1000;
const TZ_OFFSET_MS = 5 * 3600 * 1000; // Tashkent (UTC+5)

// Report periods. "day" starts at Tashkent midnight; the others are trailing windows.
const REPORT_PERIODS = {
  day: { title: 'Kunlik', slug: 'kunlik', phrase: 'Bugun' },
  week: { title: 'Haftalik', slug: 'haftalik', phrase: 'Bu hafta', days: 7 },
  month: { title: 'Oylik', slug: 'oylik', phrase: 'Bu oy', days: 30 },
  year: { title: 'Yillik', slug: 'yillik', phrase: 'Bu yil', days: 365 },
};

function startOfTashkentDay(now) {
  const t = new Date(now.getTime() + TZ_OFFSET_MS);
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - TZ_OFFSET_MS);
}

function resolvePeriod(value) {
  return Object.hasOwn(REPORT_PERIODS, value) ? value : 'week';
}

// Sales for the chosen period, ranked so the best-selling bamboo panel is
// pinned at the top (highlighted), plus the lowest-selling / unsold products.
async function getReport(period) {
  const cfg = REPORT_PERIODS[period];
  const periodEnd = new Date();
  const periodStart = cfg.days ? new Date(periodEnd.getTime() - cfg.days * DAY_MS) : startOfTashkentDay(periodEnd);

  const bambooCategories = await Category.find({
    $or: [{ slug: /bambuk|bamboo/i }, { name: /bambuk|bamboo/i }],
  })
    .select('_id')
    .lean();
  const bambooCategoryIds = new Set(bambooCategories.map((c) => String(c._id)));

  const [orders, activeProducts] = await Promise.all([
    Order.find({ createdAt: { $gte: periodStart, $lte: periodEnd }, status: { $ne: 'cancelled' } })
      .select('items totalAmount')
      .lean(),
    Product.find({ isActive: true }).select('name slug category').populate('category', 'name').lean(),
  ]);

  const productById = new Map(activeProducts.map((p) => [String(p._id), p]));

  const sold = new Map();
  let totalRevenue = 0;
  let totalUnits = 0;
  for (const order of orders) {
    totalRevenue += order.totalAmount;
    for (const item of order.items) {
      totalUnits += item.quantity;
      const productId = item.product ? String(item.product) : null;
      const key = productId || `name:${item.name}`;
      const cur = sold.get(key) || { productId, name: item.name, quantity: 0, revenue: 0 };
      cur.quantity += item.quantity;
      cur.revenue += item.subtotal;
      sold.set(key, cur);
    }
  }

  const soldList = [...sold.values()].map((s) => {
    const p = s.productId ? productById.get(s.productId) : null;
    const categoryId = p?.category?._id ? String(p.category._id) : null;
    return {
      ...s,
      category: p?.category?.name || null,
      isBamboo: categoryId ? bambooCategoryIds.has(categoryId) : false,
    };
  });
  soldList.sort((a, b) => b.quantity - a.quantity);

  const bambooBestSeller = soldList.filter((s) => s.isBamboo).sort((a, b) => b.quantity - a.quantity)[0] || null;
  const topProducts = soldList.filter((s) => s !== bambooBestSeller).slice(0, MAX_LIST_SIZE);

  const soldQtyByProductId = new Map(soldList.filter((s) => s.productId).map((s) => [s.productId, s.quantity]));
  const ranked = activeProducts
    .map((p) => ({
      productId: String(p._id),
      name: p.name,
      category: p.category?.name || null,
      quantity: soldQtyByProductId.get(String(p._id)) || 0,
    }))
    .sort((a, b) => a.quantity - b.quantity);

  const unsold = ranked.filter((p) => p.quantity === 0);
  const worstSellers = (unsold.length >= MIN_WORST_SELLERS ? unsold : ranked).slice(0, MAX_LIST_SIZE);

  return {
    period,
    periodTitle: cfg.title,
    periodPhrase: cfg.phrase,
    periodStart,
    periodEnd,
    totalRevenue,
    totalUnits,
    totalOrders: orders.length,
    bambooBestSeller,
    topProducts,
    worstSellers,
    unsoldCount: unsold.length,
  };
}

router.get(
  '/',
  requireAdmin,
  asyncHandler(async (_req, res) => {
    const startOfDay = startOfTashkentDay(new Date());

    const [byStatus, revenue, today, products, hiddenProducts, categories, recent] = await Promise.all([
      Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, sum: { $sum: '$totalAmount' } } },
      ]),
      Order.countDocuments({ createdAt: { $gte: startOfDay } }),
      Product.countDocuments(),
      Product.countDocuments({ isActive: false }),
      Category.countDocuments(),
      Order.find().sort({ createdAt: -1 }).limit(6).select('orderNumber customer.fullName customer.phone totalAmount status createdAt').lean(),
    ]);

    const orders = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
    byStatus.forEach((b) => {
      orders[b._id] = b.n;
    });
    orders.all = Object.values(orders).reduce((a, b) => a + b, 0);

    res.json({
      orders,
      todayOrders: today,
      revenue: revenue[0]?.sum || 0,
      products,
      hiddenProducts,
      categories,
      recent,
    });
  })
);

router.get(
  '/report',
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.json(await getReport(resolvePeriod(req.query.period)));
  })
);

router.get(
  '/report/pdf',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const period = resolvePeriod(req.query.period);
    const data = await getReport(period);
    const filename = `${REPORT_PERIODS[period].slug}-hisobot-${data.periodEnd.toISOString().slice(0, 10)}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    doc.pipe(res);
    buildReportPdf(doc, data);
    doc.end();
  })
);

export default router;

import { Router } from 'express';
import mongoose from 'mongoose';
import Product, { CATEGORY_TREE, PRODUCT_CATEGORIES } from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';
import { asyncHandler, HttpError, str, bool, escapeRegex, uniqueSlug, slugify } from '../utils/http.js';
import { deleteImages } from '../utils/storage.js';

const router = Router();

const SORTS = {
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
  name: { name: 1 },
};

// category is a fixed string on Product (see PRODUCT_CATEGORIES) — no Category
// collection to join. API responses still send { name, slug } for display, to
// match what the catalog/filter UI already expects.
function withCategoryObject(doc) {
  return { ...doc, category: doc.category ? { name: doc.category, slug: slugify(doc.category) } : null };
}

function buildFilter(query, admin) {
  const filter = {};
  if (!admin) filter.isActive = true;
  else if (query.status === 'active') filter.isActive = true;
  else if (query.status === 'hidden') filter.isActive = false;

  const q = str(query.q, 100);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { shortDescription: rx }, { description: rx }];
  }

  if (query.category) {
    const c = str(query.category, 100);
    // Accepts either the exact category name or its slug (the catalog filter
    // sends a slug, the admin filter sends the name). Parent categories with
    // subcategories (e.g. "Aksessuarlar") also include all child categories.
    const parent = CATEGORY_TREE.find(
      (cat) => cat.subcategories.length > 0 && (cat.name === c || slugify(cat.name) === c)
    );
    if (parent) {
      filter.category = { $in: [parent.name, ...parent.subcategories] };
    } else {
      const match = PRODUCT_CATEGORIES.find((name) => name === c || slugify(name) === c);
      if (!match) return null;
      filter.category = match;
    }
  }
  if (query.featured === '1') filter.featured = true;
  return filter;
}

async function listProducts(req, res, admin) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
  const filter = buildFilter(req.query, admin);
  if (!filter) return res.json({ items: [], total: 0, page, pages: 0 });

  const sort = SORTS[req.query.sort] || SORTS.newest;
  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  return res.json({ items: items.map(withCategoryObject), total, page, pages: Math.ceil(total / limit) });
}

async function parseProduct(body = {}) {
  const errors = {};
  const name = str(body.name, 200);
  if (!name) errors.name = 'Mahsulot nomini kiriting';

  const price = Number(body.price);
  if (body.price === '' || body.price === null || !Number.isFinite(price) || price < 0) {
    errors.price = 'To‘g‘ri narx kiriting';
  }

  let oldPrice = null;
  if (body.oldPrice !== undefined && body.oldPrice !== null && body.oldPrice !== '') {
    oldPrice = Number(body.oldPrice);
    if (!Number.isFinite(oldPrice) || oldPrice < 0) errors.oldPrice = 'Eski narx noto‘g‘ri';
  }

  let stock = null;
  if (body.stock !== undefined && body.stock !== null && body.stock !== '') {
    stock = Number(body.stock);
    if (!Number.isInteger(stock) || stock < 0) errors.stock = 'Soni 0 yoki undan katta butun son bo‘lsin';
  }

  const category = str(body.category, 100);
  if (!PRODUCT_CATEGORIES.includes(category)) errors.category = 'Kategoriyani tanlang';

  const images = Array.isArray(body.images) ? body.images.slice(0, 12) : [];
  const cleanImages = [];
  for (const img of images) {
    const url = str(img?.url, 1000);
    if (!url) continue;
    if (!/^(https:\/\/|\/uploads\/)/.test(url)) {
      errors.images = 'Rasm manzili noto‘g‘ri';
      break;
    }
    cleanImages.push({ url, publicId: str(img?.publicId, 300) });
  }

  if (Object.keys(errors).length) throw new HttpError(400, Object.values(errors)[0], errors);

  return {
    name,
    price: Math.round(price),
    oldPrice: oldPrice === null ? null : Math.round(oldPrice),
    unit: str(body.unit, 20) || 'dona',
    category,
    shortDescription: str(body.shortDescription, 300),
    description: str(body.description, 10000),
    images: cleanImages,
    stock,
    // A tracked quantity decides availability; otherwise the manual toggle does
    inStock: stock === null ? bool(body.inStock, true) : stock > 0,
    isActive: bool(body.isActive, true),
    featured: bool(body.featured, false),
  };
}

// ---------- Public ----------
router.get('/', asyncHandler((req, res) => listProducts(req, res, false)));

// Used by the cart to refresh prices/availability
router.post(
  '/lookup',
  asyncHandler(async (req, res) => {
    const ids = (Array.isArray(req.body?.ids) ? req.body.ids : [])
      .slice(0, 100)
      .filter((id) => mongoose.isValidObjectId(id));
    const products = await Product.find({ _id: { $in: ids }, isActive: true })
      .select('name slug price unit images inStock stock')
      .lean();
    res.json(
      products.map((p) => ({
        _id: p._id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        unit: p.unit,
        image: p.images?.[0]?.url || '',
        inStock: p.stock !== null && p.stock !== undefined ? p.stock > 0 : p.inStock,
        stock: p.stock ?? null,
      }))
    );
  })
);

// ---------- Admin ----------
router.get('/admin/list', requireAdmin, asyncHandler((req, res) => listProducts(req, res, true)));

router.get(
  '/admin/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const p = await Product.findById(req.params.id).lean();
    if (!p) throw new HttpError(404, 'Mahsulot topilmadi');
    res.json(withCategoryObject(p));
  })
);

router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = await parseProduct(req.body);
    const slug = await uniqueSlug(Product, data.name);
    const product = await Product.create({ ...data, slug });
    res.status(201).json(product);
  })
);

router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const product = await Product.findById(req.params.id);
    if (!product) throw new HttpError(404, 'Mahsulot topilmadi');
    const data = await parseProduct(req.body);

    const keep = new Set(data.images.map((i) => i.publicId).filter(Boolean));
    const removed = product.images.map((i) => i.publicId).filter((id) => id && !keep.has(id));

    if (data.name !== product.name) product.slug = await uniqueSlug(Product, data.name, product._id);
    Object.assign(product, data);
    await product.save();
    await deleteImages(removed);
    res.json(product);
  })
);

// Quick toggles from the product list
router.patch(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const update = {};
    for (const key of ['isActive', 'inStock', 'featured']) {
      if (req.body?.[key] !== undefined) update[key] = bool(req.body[key]);
    }
    if (!Object.keys(update).length) throw new HttpError(400, 'O‘zgartirish uchun maydon yo‘q');
    const product = await Product.findById(req.params.id);
    if (!product) throw new HttpError(404, 'Mahsulot topilmadi');
    // Availability of a product with a tracked quantity follows that quantity
    if (product.stock !== null && product.stock !== undefined) delete update.inStock;
    Object.assign(product, update);
    await product.save();
    res.json(product);
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) throw new HttpError(404, 'Mahsulot topilmadi');
    await deleteImages(product.images.map((i) => i.publicId));
    res.json({ message: 'Mahsulot o‘chirildi' });
  })
);

// Public detail (kept last so it doesn't shadow /admin/*)
router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const slug = str(req.params.slug, 120);
    const product = await Product.findOne({ slug, isActive: true }).lean();
    if (!product) throw new HttpError(404, 'Mahsulot topilmadi');
    const related = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
      isActive: true,
    })
      .sort({ createdAt: -1 })
      .limit(4)
      .lean();
    res.json({ product: withCategoryObject(product), related: related.map(withCategoryObject) });
  })
);

export default router;

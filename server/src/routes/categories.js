import { Router } from 'express';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { requireAdmin } from '../middleware/auth.js';
import { asyncHandler, HttpError, str, uniqueSlug } from '../utils/http.js';
import { deleteImage } from '../utils/storage.js';

const router = Router();

function parseImage(img) {
  if (!img || typeof img !== 'object') return { url: '', publicId: '' };
  const url = str(img.url, 1000);
  if (url && !/^(https:\/\/|\/uploads\/)/.test(url)) throw new HttpError(400, 'Rasm manzili noto‘g‘ri');
  return { url, publicId: str(img.publicId, 300) };
}

function parseBody(body = {}) {
  const name = str(body.name, 100);
  if (!name) throw new HttpError(400, 'Kategoriya nomini kiriting');
  const order = Number.parseInt(body.order, 10);
  return {
    name,
    description: str(body.description, 500),
    order: Number.isFinite(order) ? order : 0,
    image: parseImage(body.image),
  };
}

// Public: list with number of visible products in each
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [cats, counts] = await Promise.all([
      Category.find().sort({ order: 1, name: 1 }).lean(),
      Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: '$category', n: { $sum: 1 } } }]),
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c.n]));
    res.json(cats.map((c) => ({ ...c, productCount: map.get(String(c._id)) || 0 })));
  })
);

router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const data = parseBody(req.body);
    const slug = await uniqueSlug(Category, data.name);
    const cat = await Category.create({ ...data, slug });
    res.status(201).json(cat);
  })
);

router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const cat = await Category.findById(req.params.id);
    if (!cat) throw new HttpError(404, 'Kategoriya topilmadi');
    const data = parseBody(req.body);
    const oldImage = cat.image?.publicId;
    if (data.name !== cat.name) cat.slug = await uniqueSlug(Category, data.name, cat._id);
    Object.assign(cat, data);
    await cat.save();
    if (oldImage && oldImage !== data.image.publicId) await deleteImage(oldImage);
    res.json(cat);
  })
);

router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Noto‘g‘ri identifikator');
    const cat = await Category.findById(req.params.id);
    if (!cat) throw new HttpError(404, 'Kategoriya topilmadi');
    const count = await Product.countDocuments({ category: cat._id });
    if (count > 0) {
      throw new HttpError(
        409,
        `Bu kategoriyada ${count} ta mahsulot bor. Avval ularni boshqa kategoriyaga o‘tkazing yoki o‘chiring`
      );
    }
    await cat.deleteOne();
    if (cat.image?.publicId) await deleteImage(cat.image.publicId);
    res.json({ message: 'Kategoriya o‘chirildi' });
  })
);

export default router;

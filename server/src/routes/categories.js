import { Router } from 'express';
import Product, { CATEGORY_TREE } from '../models/Product.js';
import { asyncHandler, slugify } from '../utils/http.js';

const router = Router();

// Categories are a fixed tree (see CATEGORY_TREE on the Product model),
// returning top-level categories with nested subcategories and live product counts.
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const counts = await Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', n: { $sum: 1 } } },
    ]);
    const countByName = new Map(counts.map((c) => [c._id, c.n]));

    res.json(
      CATEGORY_TREE.map((cat, i) => {
        const parentSlug = slugify(cat.name);
        const subcategories = cat.subcategories.map((subName, j) => ({
          _id: subName,
          name: subName,
          slug: slugify(subName),
          order: j,
          image: { url: '', publicId: '' },
          productCount: countByName.get(subName) || 0,
          parentName: cat.name,
          parentSlug,
        }));
        const ownCount = countByName.get(cat.name) || 0;
        const subTotal = subcategories.reduce((sum, s) => sum + s.productCount, 0);

        return {
          _id: cat.name,
          name: cat.name,
          slug: parentSlug,
          order: i,
          image: { url: '', publicId: '' },
          productCount: ownCount + subTotal,
          subcategories,
        };
      })
    );
  })
);

export default router;

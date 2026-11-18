import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { asyncHandler, HttpError, str } from '../utils/http.js';
import { upload, storeImage, deleteImage } from '../utils/storage.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';

const router = Router();

router.post(
  '/',
  requireAdmin,
  upload.array('images', 10),
  asyncHandler(async (req, res) => {
    if (!req.files?.length) throw new HttpError(400, 'Rasm tanlanmagan');
    const images = [];
    for (const file of req.files) {
      // eslint-disable-next-line no-await-in-loop
      images.push(await storeImage(file));
    }
    res.status(201).json({ images });
  })
);

// Removes an uploaded image that is not (or no longer) used by any product/category
router.post(
  '/delete',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const publicId = str(req.body?.publicId, 300);
    if (!publicId) throw new HttpError(400, 'publicId kerak');
    const used =
      (await Product.exists({ 'images.publicId': publicId })) ||
      (await Category.exists({ 'image.publicId': publicId }));
    if (!used) await deleteImage(publicId);
    res.json({ ok: true });
  })
);

export default router;

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { v2 as cloudinary } from 'cloudinary';
import { HttpError } from './http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Old uploads kept on disk by earlier versions are still served from here
export const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

// Without Cloudinary, images live in MongoDB so they survive restarts and
// redeploys on hosts whose disk is wiped (e.g. Render free tier).
const StoredImage = mongoose.model(
  'StoredImage',
  new mongoose.Schema(
    {
      data: { type: Buffer, required: true },
      contentType: { type: String, required: true },
      size: { type: Number, required: true },
    },
    { timestamps: true }
  )
);

export const DB_IMAGE_PREFIX = '/uploads/db/';
const MAX_SIDE = 1600;

// Shrinks a photo so the free 512 MB database holds thousands of them
async function compress(buffer) {
  return sharp(buffer, { failOn: 'none' })
    .rotate() // respect the phone's EXIF orientation
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
}

/** Returns { data, contentType } for a URL like /uploads/db/<id>.webp, or null. */
export async function findDbImage(fileName) {
  const id = String(fileName || '').replace(/\.[a-z0-9]+$/i, '');
  if (!mongoose.isValidObjectId(id)) return null;
  return StoredImage.findById(id).select('data contentType').lean();
}

const ALLOWED = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
};

export const useCloudinary = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
);

if (useCloudinary) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED[file.mimetype]) return cb(null, true);
    return cb(new HttpError(400, 'Faqat JPG, PNG, WEBP, AVIF yoki GIF rasmlar qabul qilinadi'));
  },
});

// Basic magic-byte check so a renamed non-image can't slip through
function looksLikeImage(buf) {
  if (!buf || buf.length < 12) return false;
  const hex = buf.subarray(0, 12).toString('hex');
  return (
    hex.startsWith('ffd8ff') || // jpg
    hex.startsWith('89504e47') || // png
    hex.startsWith('47494638') || // gif
    (hex.startsWith('52494646') && buf.subarray(8, 12).toString() === 'WEBP') ||
    buf.subarray(4, 12).toString().startsWith('ftypavi')
  );
}

export async function storeImage(file) {
  if (!looksLikeImage(file.buffer)) {
    throw new HttpError(400, `"${file.originalname}" rasm fayli emas`);
  }
  if (useCloudinary) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'cornice-decor', resource_type: 'image' },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      stream.end(file.buffer);
    });
    return { url: result.secure_url, publicId: result.public_id };
  }
  let data;
  try {
    data = await compress(file.buffer);
  } catch {
    throw new HttpError(400, `"${file.originalname}" rasmini o‘qib bo‘lmadi`);
  }
  const doc = await StoredImage.create({ data, contentType: 'image/webp', size: data.length });
  return { url: `${DB_IMAGE_PREFIX}${doc._id}.webp`, publicId: `db:${doc._id}` };
}

export async function deleteImage(publicId) {
  if (!publicId) return;
  try {
    if (publicId.startsWith('db:')) {
      const id = publicId.slice(3);
      if (mongoose.isValidObjectId(id)) await StoredImage.deleteOne({ _id: id });
    } else if (publicId.startsWith('local:')) {
      const name = path.basename(publicId.slice(6));
      await fs.unlink(path.join(LOCAL_UPLOAD_DIR, name));
    } else if (useCloudinary) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (e) {
    console.warn('Rasmni o‘chirib bo‘lmadi:', publicId, e.message);
  }
}

export async function deleteImages(list = []) {
  await Promise.all(list.filter(Boolean).map((id) => deleteImage(id)));
}

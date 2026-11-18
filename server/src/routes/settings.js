import { Router } from 'express';
import Settings from '../models/Settings.js';
import { requireAdmin } from '../middleware/auth.js';
import { asyncHandler, HttpError, str } from '../utils/http.js';

const router = Router();

const TEXT_FIELDS = {
  phone: 40,
  phone2: 40,
  email: 120,
  address: 300,
  aboutTitle: 120,
  aboutText: 5000,
  deliveryNote: 300,
};
const URL_FIELDS = ['telegram', 'instagram', 'mapUrl', 'mapEmbed', 'heroImage'];

function publicView(doc) {
  const o = doc.toObject();
  delete o._id;
  delete o.__v;
  delete o.key;
  return o;
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.json(publicView(await Settings.getMain()));
  })
);

router.put(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const doc = await Settings.getMain();

    for (const [key, max] of Object.entries(TEXT_FIELDS)) {
      if (body[key] !== undefined) doc[key] = str(body[key], max);
    }
    for (const key of URL_FIELDS) {
      if (body[key] === undefined) continue;
      const v = str(body[key], 1000);
      if (v && !/^(https:\/\/|\/uploads\/)/.test(v)) {
        throw new HttpError(400, 'Havolalar https:// bilan boshlanishi kerak');
      }
      doc[key] = v;
    }
    if (Array.isArray(body.workingHours)) {
      doc.workingHours = body.workingHours
        .slice(0, 10)
        .map((h) => ({ days: str(h?.days, 60), time: str(h?.time, 60) }))
        .filter((h) => h.days || h.time);
    }
    await doc.save();
    res.json(publicView(doc));
  })
);

export default router;

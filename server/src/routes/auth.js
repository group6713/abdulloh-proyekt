import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import Admin from '../models/Admin.js';
import { requireAdmin, signAdminToken } from '../middleware/auth.js';
import { asyncHandler, HttpError, str } from '../utils/http.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: 'Juda ko‘p urinish. 15 daqiqadan so‘ng qayta urinib ko‘ring' },
});

// Used to keep response time similar when the username doesn't exist
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

router.post(
  '/login',
  loginLimiter,
  asyncHandler(async (req, res) => {
    const username = str(req.body?.username, 60).toLowerCase();
    const password = String(req.body?.password ?? '').slice(0, 200);
    if (!username || !password) throw new HttpError(400, 'Login va parolni kiriting');

    const admin = await Admin.findOne({ username });
    const ok = await bcrypt.compare(password, admin ? admin.passwordHash : DUMMY_HASH);
    if (!admin || !ok) throw new HttpError(401, 'Login yoki parol noto‘g‘ri');

    admin.lastLoginAt = new Date();
    await admin.save();
    res.json({ token: signAdminToken(admin), admin: { username: admin.username } });
  })
);

router.get('/me', requireAdmin, (req, res) => {
  res.json({ admin: { username: req.admin.username, lastLoginAt: req.admin.lastLoginAt } });
});

router.put(
  '/password',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const current = String(req.body?.currentPassword ?? '');
    const next = String(req.body?.newPassword ?? '');
    if (!(await bcrypt.compare(current, req.admin.passwordHash))) {
      throw new HttpError(400, 'Joriy parol noto‘g‘ri');
    }
    if (next.length < 6 || next.length > 100) {
      throw new HttpError(400, 'Yangi parol kamida 6 ta belgidan iborat bo‘lsin');
    }
    req.admin.passwordHash = await bcrypt.hash(next, 12);
    req.admin.tokenVersion += 1; // log out every other session
    await req.admin.save();
    res.json({ message: 'Parol yangilandi', token: signAdminToken(req.admin) });
  })
);

export default router;

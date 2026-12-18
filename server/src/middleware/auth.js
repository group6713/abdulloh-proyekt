import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

export function signAdminToken(admin) {
  return jwt.sign(
    { sub: admin._id.toString(), role: 'admin', tv: admin.tokenVersion },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '12h', algorithm: 'HS256' }
  );
}

// Every admin API route goes through this: a valid signed token with role=admin,
// belonging to an existing admin whose token version still matches.
export async function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) return res.status(401).json({ message: 'Avtorizatsiya talab qilinadi' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (payload.role !== 'admin') {
      return res.status(403).json({ message: 'Ruxsat yo‘q' });
    }
    const admin = await Admin.findById(payload.sub);
    if (!admin || admin.tokenVersion !== payload.tv) {
      return res.status(401).json({ message: 'Sessiya tugagan. Qayta kiring' });
    }
    req.admin = admin;
    return next();
  } catch {
    return res.status(401).json({ message: 'Sessiya tugagan. Qayta kiring' });
  }
}

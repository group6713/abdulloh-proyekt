import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';
import Settings from '../models/Settings.js';
import Product from '../models/Product.js';

export async function ensureAdmin() {
  const username = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const existing = await Admin.findOne({ username });

  if (!existing) {
    if (!password) {
      console.warn('⚠️  ADMIN_PASSWORD o‘rnatilmagan — admin hisobi yaratilmadi.');
      return;
    }
    await Admin.create({ username, passwordHash: await bcrypt.hash(password, 12) });
    console.log(`✓ Admin hisobi yaratildi: "${username}"`);
    return;
  }

  if (process.env.ADMIN_RESET_PASSWORD === 'true' && password) {
    existing.passwordHash = await bcrypt.hash(password, 12);
    existing.tokenVersion += 1;
    await existing.save();
    console.log('✓ Admin paroli ADMIN_PASSWORD qiymatiga qaytarildi. ADMIN_RESET_PASSWORD ni false qiling.');
  }
}

// Categories that were merged into one; products still carrying an old name would be
// invisible in the catalog and fail validation on save. Idempotent, runs on every start.
const LEGACY_CATEGORIES = { 'PU panel': 'PU 3D dekor', '3D dekor': 'PU 3D dekor' };

export async function migrateLegacyCategories() {
  for (const [from, to] of Object.entries(LEGACY_CATEGORIES)) {
    const res = await Product.updateMany({ category: from }, { $set: { category: to } });
    if (res.modifiedCount) console.log(`✓ ${res.modifiedCount} ta mahsulot kategoriyasi "${from}" → "${to}" ga o‘tkazildi`);
  }
}

export async function ensureDefaults() {
  await ensureAdmin();
  await Settings.getMain();
  await migrateLegacyCategories();
}

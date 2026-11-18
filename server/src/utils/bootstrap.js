import bcrypt from 'bcryptjs';
import Admin from '../models/Admin.js';
import Category from '../models/Category.js';
import Settings from '../models/Settings.js';

const DEFAULT_CATEGORIES = [
  { name: 'Bambuk panellar', slug: 'bambuk-panellar', description: 'Tabiiy bambukdan tayyorlangan ekologik toza panellar' },
  { name: 'Dekorativ panellar', slug: 'dekorativ-panellar', description: 'Interyerga o‘ziga xos ko‘rinish beruvchi panellar' },
  { name: 'Devor panellari', slug: 'devor-panellari', description: 'Devorlar uchun zamonaviy va amaliy yechimlar' },
  { name: 'Karnizlar (moldinglar)', slug: 'karnizlar-moldinglar', description: 'Shift va devorlar uchun karniz va moldinglar' },
  { name: 'Interyer dekorlari', slug: 'interyer-dekorlari', description: 'Uy va ofis uchun dekor buyumlari' },
  { name: 'Boshqa mahsulotlar', slug: 'boshqa-mahsulotlar', description: 'Aksessuarlar va qo‘shimcha mahsulotlar' },
];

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

export async function ensureDefaults() {
  await ensureAdmin();
  if ((await Category.estimatedDocumentCount()) === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES.map((c, i) => ({ ...c, order: i + 1 })));
    console.log('✓ Standart kategoriyalar qo‘shildi');
  }
  await Settings.getMain();
}

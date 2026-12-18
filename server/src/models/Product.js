import mongoose from 'mongoose';

// Fixed set of categories — not a database collection.
// Subcategories under "Aksessuarlar" remain first-class category values on Product
// so existing MongoDB documents and filters keep working unchanged.
export const BAMBOO_CATEGORY = 'Bambuk panel';
export const AKSESSUAR_SUBCATEGORIES = [
  'Konechka',
  'Ichki burchak',
  'Tashqi burchak',
  'Podsvetkali',
  'Kley',
];
export const CATEGORY_TREE = [
  { name: BAMBOO_CATEGORY, subcategories: [] },
  { name: 'MDF panel', subcategories: [] },
  { name: 'PU 3D dekor', subcategories: [] },
  { name: 'Aksessuarlar', subcategories: AKSESSUAR_SUBCATEGORIES },
];
export const PRODUCT_CATEGORIES = CATEGORY_TREE.flatMap((c) => [c.name, ...c.subcategories]);

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Mahsulot nomi majburiy'], trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true },
    price: { type: Number, required: [true, 'Narx majburiy'], min: [0, 'Narx manfiy bo‘lmasligi kerak'] },
    oldPrice: { type: Number, min: 0, default: null },
    unit: { type: String, trim: true, maxlength: 20, default: 'dona' },
    category: {
      type: String,
      required: [true, 'Kategoriya majburiy'],
      enum: { values: PRODUCT_CATEGORIES, message: 'Noto‘g‘ri kategoriya' },
      index: true,
    },
    shortDescription: { type: String, trim: true, maxlength: 300, default: '' },
    description: { type: String, trim: true, maxlength: 10000, default: '' },
    images: { type: [imageSchema], default: [] },
    // Units available; null = not tracked (inStock is then set by hand)
    // Never below 0: orders decrement it atomically with a { stock: { $gte: qty } } guard
    stock: { type: Number, min: [0, 'Qoldiq manfiy bo‘lishi mumkin emas'], default: null },
    inStock: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ isActive: 1, category: 1, price: 1 });
productSchema.index({ isActive: 1, createdAt: -1 });

export default mongoose.model('Product', productSchema);

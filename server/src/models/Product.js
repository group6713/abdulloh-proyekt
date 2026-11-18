import mongoose from 'mongoose';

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
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Kategoriya majburiy'],
      index: true,
    },
    shortDescription: { type: String, trim: true, maxlength: 300, default: '' },
    description: { type: String, trim: true, maxlength: 10000, default: '' },
    images: { type: [imageSchema], default: [] },
    // Units available; null = not tracked (inStock is then set by hand)
    stock: { type: Number, min: [0, 'Soni manfiy bo‘lmasligi kerak'], default: null },
    inStock: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ isActive: 1, category: 1, price: 1 });
productSchema.index({ isActive: 1, createdAt: -1 });

export default mongoose.model('Product', productSchema);

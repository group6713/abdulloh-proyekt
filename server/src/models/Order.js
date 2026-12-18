import mongoose from 'mongoose';

export const ORDER_STATUSES = ['new', 'confirmed', 'delivering', 'completed', 'cancelled'];

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: { type: String, required: true },
    slug: { type: String, default: '' },
    image: { type: String, default: '' },
    unit: { type: String, default: 'dona' },
    price: { type: Number, required: true, min: 0 }, // price at the moment of ordering (from DB)
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    customer: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      age: { type: Number, min: 1, max: 120 },
      region: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
      street: { type: String, required: true, trim: true },
      notes: { type: String, trim: true, default: '' },
    },
    items: { type: [itemSchema], validate: (v) => Array.isArray(v) && v.length > 0 },
    totalItems: { type: Number, required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: 'new', index: true },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: ORDER_STATUSES },
        at: { type: Date, default: Date.now },
      },
    ],
    adminNote: { type: String, trim: true, maxlength: 2000, default: '' },
    // Units taken from Product.stock for this order (tracked products only).
    // Empty for old orders created before stock was decremented, so cancelling
    // them never adds stock that was never taken.
    reservedStock: {
      type: [
        {
          _id: false,
          product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
          quantity: { type: Number, min: 1 },
        },
      ],
      default: [],
    },
    stockReleased: { type: Boolean, default: false },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });

export default mongoose.model('Order', orderSchema);

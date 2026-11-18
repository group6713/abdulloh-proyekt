import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

// Atomic, collision-free order numbers: CD-001001, CD-001002 ...
export async function nextOrderNumber() {
  const doc = await Counter.findOneAndUpdate(
    { _id: 'order' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `CD-${String(1000 + doc.seq).padStart(6, '0')}`;
}

export default Counter;

import mongoose from 'mongoose';

const rosterEntrySchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    date: { type: String, required: true }, // 'YYYY-MM-DD'
    status: {
      type: String,
      enum: ['work', 'off', 'leave', 'comp-off', 'holiday'],
      required: true,
    },
    brandProcessesCovered: [{ type: mongoose.Schema.Types.ObjectId, ref: 'BrandProcess' }],
    locked: { type: Boolean, default: false },
  },
  { _id: true }
);

const rosterSchema = new mongoose.Schema(
  {
    month: { type: String, required: true, unique: true }, // 'YYYY-MM', e.g., '2026-12'
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    podReviewed: { type: Boolean, default: false },
    entries: [rosterEntrySchema],
  },
  { timestamps: true }
);

export default mongoose.model('Roster', rosterSchema);
import mongoose from 'mongoose';

const leaveSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    date: { type: String, required: true }, // 'YYYY-MM-DD'
    type: { type: String, enum: ['leave', 'comp-off'], required: true, default: 'leave' },
    approved: { type: Boolean, default: true },
  },
  { timestamps: true }
);

leaveSchema.index({ employee: 1, date: 1 }, { unique: true });

export default mongoose.model('Leave', leaveSchema);
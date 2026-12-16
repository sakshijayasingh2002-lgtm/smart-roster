import mongoose from 'mongoose';

const assignmentSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    brandProcess: { type: mongoose.Schema.Types.ObjectId, ref: 'BrandProcess', required: true },
    role: { type: String, enum: ['primary', 'backup'], required: true, default: 'primary' },
  },
  { timestamps: true }
);

assignmentSchema.index({ employee: 1, brandProcess: 1 }, { unique: true });

export default mongoose.model('Assignment', assignmentSchema);
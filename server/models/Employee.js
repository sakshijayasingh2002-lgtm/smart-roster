import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    pod: { type: mongoose.Schema.Types.ObjectId, ref: 'Pod', required: true },
    // 0 = Sunday, 1 = Monday, ..., 6 = Saturday (null = no preference)
    preferredOffDay: { type: Number, min: 0, max: 6, default: null },
    dailyCapacity: { type: Number, default: 4, min: 1 },
    active: { type: Boolean, default: true },
    compOffCredits: { type: Number, default: 0, min: 0 }, // Earned when working on a public holiday
  },
  { timestamps: true }
);

export default mongoose.model('Employee', employeeSchema);
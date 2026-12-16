import mongoose from 'mongoose';

const brandProcessSchema = new mongoose.Schema(
  {
    brand: { type: mongoose.Schema.Types.ObjectId, ref: 'Brand', required: true },
    process: { type: String, required: true, trim: true }, // e.g., 'CS', 'ACC', 'NDR', 'Retention'
    calendar: {
      type: String,
      enum: ['every_day', 'off_holidays', 'off_sundays_and_holidays'],
      required: true,
      default: 'every_day',
    },
    minimumStaff: { type: Number, default: 1, min: 1 },
    // Optional overrides for specific days of week (0=Sun..6=Sat) or YYYY-MM-DD dates
    specialDayMinimums: [
      {
        dayOfWeek: { type: Number, min: 0, max: 6 },
        date: { type: String }, // 'YYYY-MM-DD'
        minimumStaff: { type: Number, required: true, min: 1 },
      },
    ],
  },
  { timestamps: true }
);

brandProcessSchema.index({ brand: 1, process: 1 }, { unique: true });

export default mongoose.model('BrandProcess', brandProcessSchema);
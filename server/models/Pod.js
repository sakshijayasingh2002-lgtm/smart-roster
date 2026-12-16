import mongoose from 'mongoose';

const podSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Pod', podSchema);
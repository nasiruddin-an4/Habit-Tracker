import mongoose from 'mongoose';

const CheckSchema = new mongoose.Schema({
  monthKey: { type: String, required: true, unique: true },
  checks: { type: Map, of: [Boolean], default: {} }
}, { timestamps: true });

export default mongoose.models.Check || mongoose.model('Check', CheckSchema);

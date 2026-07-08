import mongoose from 'mongoose';

const PlanItemSchema = new mongoose.Schema({
  id: { type: String, required: true },
  title: { type: String, required: true },
  completed: { type: Boolean, default: false },
  time: { type: String },
  notes: { type: String },
  color: { type: String }
}, { _id: false });

const PlanSchema = new mongoose.Schema({
  dateKey: { type: String, required: true, unique: true },
  plans: { type: [PlanItemSchema], default: [] }
}, { timestamps: true });

export default mongoose.models.Plan || mongoose.model('Plan', PlanSchema);

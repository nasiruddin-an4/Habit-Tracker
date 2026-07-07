import mongoose from 'mongoose';

const HabitSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  emoji: { type: String, default: '' },
}, { timestamps: true });

export default mongoose.models.Habit || mongoose.model('Habit', HabitSchema);

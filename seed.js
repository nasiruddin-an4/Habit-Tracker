const mongoose = require('mongoose');

const HabitSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  emoji: { type: String, default: '' },
}, { timestamps: true });

const Habit = mongoose.models.Habit || mongoose.model('Habit', HabitSchema);

const defaultHabits = [
  { id: 'h1', name: "Wake up at 06:00", emoji: "⏰" },
  { id: 'h2', name: "Meditation", emoji: "🧘" },
  { id: 'h3', name: "GYM", emoji: "🏋️" },
  { id: 'h4', name: "Cold shower", emoji: "🚿" },
  { id: 'h5', name: "Work", emoji: "💼" },
  { id: 'h6', name: "Read 10 pages", emoji: "📖" },
  { id: 'h7', name: "No sugar", emoji: "🍬" },
  { id: 'h8', name: "No alcohol", emoji: "🚫" },
  { id: 'h9', name: "Planning", emoji: "🗒️" },
  { id: 'h10', name: "Sleep before 23:00", emoji: "😴" }
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URL);
    console.log('Connected to MongoDB');
    for (const h of defaultHabits) {
      await Habit.findOneAndUpdate({ id: h.id }, h, { upsert: true });
    }
    console.log('Seeded default habits successfully!');
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

seed();

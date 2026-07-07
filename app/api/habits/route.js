import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import Habit from '@/models/Habit';

export async function GET() {
  try {
    await connectMongo();
    const habits = await Habit.find({}).lean();
    return NextResponse.json({ success: true, data: habits });
  } catch (error) {
    console.error('Error GET /api/habits:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await connectMongo();
    const body = await request.json();
    const { id, name, emoji } = body;
    const newHabit = await Habit.create({ id, name, emoji });
    return NextResponse.json({ success: true, data: newHabit });
  } catch (error) {
    console.error('Error POST /api/habits:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

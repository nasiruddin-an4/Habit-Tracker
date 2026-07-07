import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import Habit from '@/models/Habit';

export async function PUT(request, { params }) {
  try {
    await connectMongo();
    const { id } = await params;
    const body = await request.json();
    const updated = await Habit.findOneAndUpdate({ id }, body, { new: true });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error PUT /api/habits/[id]:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    await connectMongo();
    const { id } = await params;
    await Habit.findOneAndDelete({ id });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error DELETE /api/habits/[id]:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

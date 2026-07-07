import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import HabitTrackerData from '@/models/HabitTracker';

export async function GET(request, { params }) {
  try {
    await connectMongo();
    
    const { key } = await params;
    
    const record = await HabitTrackerData.findOne({ key });
    return NextResponse.json({ success: true, value: record ? record.value : null });
  } catch (error) {
    console.error('Error in GET /api/data/[key]:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    await connectMongo();
    const { key } = await params;
    const { value } = await request.json();

    if (typeof value !== 'string') {
      return NextResponse.json({ success: false, error: 'Value must be a string' }, { status: 400 });
    }

    await HabitTrackerData.findOneAndUpdate(
      { key },
      { value },
      { upsert: true, returnDocument: 'after' }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error in POST /api/data/[key]:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

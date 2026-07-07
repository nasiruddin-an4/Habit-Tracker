import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import Check from '@/models/Check';

export async function GET(request, { params }) {
  try {
    await connectMongo();
    const { monthKey } = await params;
    const record = await Check.findOne({ monthKey }).lean();
    return NextResponse.json({ success: true, data: record ? record.checks : {} });
  } catch (error) {
    console.error('Error GET /api/checks/[monthKey]:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    await connectMongo();
    const { monthKey } = await params;
    const body = await request.json();
    const checks = body.checks || body; // Support both {checks: ...} and raw object
    const updated = await Check.findOneAndUpdate(
      { monthKey },
      { checks },
      { upsert: true, new: true }
    );
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error POST /api/checks/[monthKey]:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

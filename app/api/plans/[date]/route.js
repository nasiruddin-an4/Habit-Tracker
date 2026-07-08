import { NextResponse } from 'next/server';
import connectMongo from '@/lib/mongodb';
import Plan from '@/models/Plan';

export async function GET(request, { params }) {
  try {
    await connectMongo();
    
    const { date } = await params;
    
    const record = await Plan.findOne({ dateKey: date });
    return NextResponse.json({ success: true, data: record ? record.plans : [] });
  } catch (error) {
    console.error('Error in GET /api/plans/[date]:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    await connectMongo();
    const { date } = await params;
    const body = await request.json();
    const plans = body.plans;

    if (!Array.isArray(plans)) {
      return NextResponse.json({ success: false, error: 'Plans must be an array' }, { status: 400 });
    }

    const updatedPlan = await Plan.findOneAndUpdate(
      { dateKey: date },
      { plans },
      { upsert: true, new: true }
    );

    return NextResponse.json({ success: true, data: updatedPlan.plans });
  } catch (error) {
    console.error('Error in POST /api/plans/[date]:', error);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

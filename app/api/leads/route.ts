import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import dbConnect from '@/lib/db';
import Lead from '@/models/Lead';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await dbConnect();

  let query: any = {};
  // Agents can only see their assigned leads
  if (session.user.role === 'agent') {
    query.assignedTo = session.user.id;
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const scoreLevel = searchParams.get('scoreLevel');
  const search = searchParams.get('search');

  if (status) query.status = status;
  if (scoreLevel) query.scoreLevel = scoreLevel;
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { propertyInterest: { $regex: search, $options: 'i' } },
    ];
  }

  const leads = await Lead.find(query)
    .populate('assignedTo', 'name email role')
    .sort({ score: -1, createdAt: -1 })
    .lean();

  return NextResponse.json(leads);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { name, email, propertyInterest, budget, status, notes, assignedTo } = body;

    if (!name || !email || !propertyInterest || budget === undefined) {
      return NextResponse.json({ error: 'Required fields: name, email, propertyInterest, budget' }, { status: 400 });
    }

    await dbConnect();

    const lead = await Lead.create({
      name,
      email,
      propertyInterest,
      budget: Number(budget),
      status: status || 'new',
      notes: notes || '',
      assignedTo: assignedTo || (session.user.role === 'agent' ? session.user.id : null),
    });

    await lead.populate('assignedTo', 'name email role');

    return NextResponse.json(lead, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create lead' }, { status: 500 });
  }
}

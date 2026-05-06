import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import dbConnect from '@/lib/db';
import Lead from '@/models/Lead';

interface Params {
  params: { id: string };
}

export async function GET(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await dbConnect();

  const lead = await Lead.findById(params.id).populate('assignedTo', 'name email role').lean();
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

  // Agents can only view their assigned leads
  if (session.user.role === 'agent') {
    const assignedId = typeof (lead as any).assignedTo === 'object'
      ? (lead as any).assignedTo?._id?.toString()
      : (lead as any).assignedTo?.toString();
    if (assignedId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  return NextResponse.json(lead);
}

export async function PUT(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    await dbConnect();

    const existing = await Lead.findById(params.id);
    if (!existing) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    // Agents can only update their assigned leads
    if (session.user.role === 'agent') {
      if (existing.assignedTo?.toString() !== session.user.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      // Agents cannot reassign leads
      delete body.assignedTo;
    }

    if (body.budget !== undefined) body.budget = Number(body.budget);

    const updated = await Lead.findByIdAndUpdate(params.id, body, {
      new: true,
      runValidators: true,
    }).populate('assignedTo', 'name email role');

    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Only admins can delete leads
  if (session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden – admin only' }, { status: 403 });
  }

  await dbConnect();
  const lead = await Lead.findByIdAndDelete(params.id);
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

  return NextResponse.json({ message: 'Lead deleted successfully' });
}

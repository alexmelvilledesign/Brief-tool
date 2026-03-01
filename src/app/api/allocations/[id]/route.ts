import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden: manager access required' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const { status, notes, teamMemberId } = body

  if (!status || !['APPROVED', 'REJECTED'].includes(status)) {
    return NextResponse.json({ error: 'status must be APPROVED or REJECTED' }, { status: 400 })
  }

  const allocation = await prisma.allocation.update({
    where: { id },
    data: {
      status: String(status),
      notes: notes ? String(notes).trim() : undefined,
      ...(teamMemberId !== undefined && { teamMemberId }),
      ...(status === 'APPROVED' && {
        approvedAt: new Date(),
        approvedBy: session.user.email ?? undefined,
      }),
    },
    include: {
      job: true,
      teamMember: { include: { user: true } },
    },
  })

  if (status === 'APPROVED') {
    await prisma.job.update({
      where: { id: allocation.jobId },
      data: { status: 'IN_PROGRESS' },
    })
  } else if (status === 'REJECTED') {
    await prisma.job.update({
      where: { id: allocation.jobId },
      data: { status: 'PENDING' },
    })
  }

  return NextResponse.json(allocation)
}

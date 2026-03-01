import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { runAutoAllocation } from '@/lib/allocator'

const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const priority = searchParams.get('priority')

  const jobs = await prisma.job.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
    },
    include: {
      allocation: {
        include: { teamMember: { include: { user: true } } },
      },
    },
    orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }],
  })

  return NextResponse.json(jobs)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden: manager access required' }, { status: 403 })
  }

  const body = await req.json()
  const { title, description, dueDate, priority, estimatedHours } = body

  if (!title || !dueDate || estimatedHours === undefined) {
    return NextResponse.json({ error: 'title, dueDate and estimatedHours are required' }, { status: 400 })
  }

  const resolvedPriority = VALID_PRIORITIES.includes(priority) ? priority : 'MEDIUM'

  const job = await prisma.job.create({
    data: {
      title: String(title).trim(),
      description: description ? String(description).trim() : null,
      dueDate: new Date(dueDate),
      priority: resolvedPriority,
      estimatedHours: parseFloat(String(estimatedHours)),
      source: 'MANUAL',
    },
  })

  const allocationResult = await runAutoAllocation([job.id])

  const jobWithAllocation = await prisma.job.findUnique({
    where: { id: job.id },
    include: {
      allocation: { include: { teamMember: { include: { user: true } } } },
    },
  })

  return NextResponse.json({ job: jobWithAllocation, allocationResult }, { status: 201 })
}

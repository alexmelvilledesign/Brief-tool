import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const members = await prisma.teamMember.findMany({
    include: {
      user: true,
      allocations: {
        where: { status: { in: ['PENDING_APPROVAL', 'APPROVED'] } },
        include: { job: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  })

  // Attach computed workload hours to each member.
  const membersWithWorkload = members.map((m) => ({
    ...m,
    currentWorkloadHours: m.allocations.reduce((sum, a) => sum + a.job.estimatedHours, 0),
  }))

  return NextResponse.json(membersWithWorkload)
}

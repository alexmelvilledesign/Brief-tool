import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')

  const allocations = await prisma.allocation.findMany({
    where: status ? { status: status as any } : undefined,
    include: {
      job: true,
      teamMember: { include: { user: true } },
    },
    orderBy: { allocatedAt: 'desc' },
  })

  return NextResponse.json(allocations)
}

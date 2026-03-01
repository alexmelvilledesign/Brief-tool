import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { runAutoAllocation } from '@/lib/allocator'

/**
 * POST /api/allocate
 * Manually trigger the auto-allocation engine for all pending jobs.
 * Manager-only.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const result = await runAutoAllocation()
  return NextResponse.json(result)
}

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { runAutoAllocation } from '@/lib/allocator'

const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']

/**
 * POST /api/ingest
 * Programmatic job submission for external tools (e.g. brief ingestion pipelines).
 * Authenticated via API key in the Authorization header:
 *   Authorization: Bearer bt_<key>
 */
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization') ?? ''
  const rawKey = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''

  if (!rawKey) {
    return NextResponse.json({ error: 'Authorization header with Bearer token required' }, { status: 401 })
  }

  const apiKey = await prisma.apiKey.findUnique({ where: { key: rawKey } })

  if (!apiKey || !apiKey.active) {
    return NextResponse.json({ error: 'Invalid or revoked API key' }, { status: 401 })
  }

  await prisma.apiKey.update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })

  const body = await req.json()
  const { title, description, dueDate, priority, estimatedHours } = body

  if (!title || !dueDate || estimatedHours === undefined) {
    return NextResponse.json(
      { error: 'title, dueDate and estimatedHours are required' },
      { status: 400 }
    )
  }

  const resolvedPriority = VALID_PRIORITIES.includes(priority) ? priority : 'MEDIUM'

  const job = await prisma.job.create({
    data: {
      title: String(title).trim(),
      description: description ? String(description).trim() : null,
      dueDate: new Date(dueDate),
      priority: resolvedPriority,
      estimatedHours: parseFloat(String(estimatedHours)),
      source: 'API',
    },
  })

  const allocationResult = await runAutoAllocation([job.id])

  const jobWithAllocation = await prisma.job.findUnique({
    where: { id: job.id },
    include: { allocation: { include: { teamMember: { include: { user: true } } } } },
  })

  return NextResponse.json({ job: jobWithAllocation, allocationResult }, { status: 201 })
}

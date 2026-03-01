import { prisma } from './prisma'

const PRIORITY_WEIGHT: Record<string, number> = {
  URGENT: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
}

export interface AllocationResult {
  allocated: Array<{ jobId: string; jobTitle: string; assigneeName: string }>
  skipped: Array<{ jobId: string; jobTitle: string; reason: string }>
  message: string
}

/**
 * Auto-allocates pending jobs to team members.
 *
 * Algorithm:
 *  1. Collect all PENDING jobs (or a specific subset if jobIds are supplied).
 *  2. Sort by priority (URGENT first) then by due date (soonest first).
 *  3. For each job, pick the team member with the highest remaining capacity,
 *     updating a running workload tally so earlier allocations are respected.
 *  4. Create Allocation records with PENDING_APPROVAL status so the manager
 *     can review before work begins.
 */
export async function runAutoAllocation(
  jobIds?: string[]
): Promise<AllocationResult> {
  const whereClause = jobIds
    ? { id: { in: jobIds }, status: 'PENDING' }
    : { status: 'PENDING' }

  const pendingJobs = await prisma.job.findMany({ where: whereClause })

  if (pendingJobs.length === 0) {
    return { allocated: [], skipped: [], message: 'No pending jobs to allocate.' }
  }

  const teamMembers = await prisma.teamMember.findMany({
    include: { user: true },
  })

  if (teamMembers.length === 0) {
    return {
      allocated: [],
      skipped: pendingJobs.map((j) => ({
        jobId: j.id,
        jobTitle: j.title,
        reason: 'No team members available.',
      })),
      message: 'No team members configured — add team members first.',
    }
  }

  // Build current workload map from existing active allocations.
  const existingAllocations = await prisma.allocation.findMany({
    where: {
      status: { in: ['PENDING_APPROVAL', 'APPROVED'] },
      teamMemberId: { in: teamMembers.map((m) => m.id) },
    },
    include: { job: true },
  })

  const workloadMap: Record<string, number> = {}
  for (const member of teamMembers) {
    workloadMap[member.id] = existingAllocations
      .filter((a) => a.teamMemberId === member.id)
      .reduce((sum, a) => sum + a.job.estimatedHours, 0)
  }

  // Sort jobs: highest priority first, then soonest due date.
  const sortedJobs = [...pendingJobs].sort((a, b) => {
    const pd = (PRIORITY_WEIGHT[b.priority] ?? 0) - (PRIORITY_WEIGHT[a.priority] ?? 0)
    if (pd !== 0) return pd
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  })

  const allocated: AllocationResult['allocated'] = []
  const skipped: AllocationResult['skipped'] = []

  for (const job of sortedJobs) {
    const sorted = [...teamMembers].sort((a, b) => {
      const aAvail = a.weeklyCapacity - (workloadMap[a.id] ?? 0)
      const bAvail = b.weeklyCapacity - (workloadMap[b.id] ?? 0)
      return bAvail - aAvail
    })

    const assignee = sorted[0]
    if (!assignee) {
      skipped.push({ jobId: job.id, jobTitle: job.title, reason: 'No assignee found.' })
      continue
    }

    await prisma.allocation.create({
      data: {
        jobId: job.id,
        teamMemberId: assignee.id,
        status: 'PENDING_APPROVAL',
      },
    })

    await prisma.job.update({
      where: { id: job.id },
      data: { status: 'ALLOCATED' },
    })

    workloadMap[assignee.id] = (workloadMap[assignee.id] ?? 0) + job.estimatedHours

    allocated.push({
      jobId: job.id,
      jobTitle: job.title,
      assigneeName: assignee.user.name ?? assignee.user.email ?? 'Unknown',
    })
  }

  return {
    allocated,
    skipped,
    message: `Allocated ${allocated.length} job(s). ${skipped.length} skipped.`,
  }
}

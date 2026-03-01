import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import PriorityBadge from '@/components/PriorityBadge'
import StatusBadge from '@/components/StatusBadge'
import { format } from 'date-fns'
import ApprovalActions from './ApprovalActions'
import RunAllocatorButton from './RunAllocatorButton'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/auth/signin')

  const isManager = session.user.role === 'MANAGER'

  const [jobCounts, pendingApprovals, teamMembers] = await Promise.all([
    prisma.job.groupBy({ by: ['status'], _count: true }),
    isManager
      ? prisma.allocation.findMany({
          where: { status: 'PENDING_APPROVAL' },
          include: { job: true, teamMember: { include: { user: true } } },
          orderBy: { allocatedAt: 'desc' },
        })
      : [],
    prisma.teamMember.findMany({
      include: {
        user: true,
        allocations: {
          where: { status: { in: ['PENDING_APPROVAL', 'APPROVED'] } },
          include: { job: true },
        },
      },
    }),
  ])

  const countByStatus = Object.fromEntries(jobCounts.map((g) => [g.status, g._count]))

  const summaryCards = [
    { label: 'Total Jobs', value: Object.values(countByStatus).reduce((a, b) => a + b, 0), color: 'text-gray-900' },
    { label: 'Pending Allocation', value: countByStatus['PENDING'] ?? 0, color: 'text-amber-600' },
    { label: 'Awaiting Approval', value: countByStatus['ALLOCATED'] ?? 0, color: 'text-blue-600' },
    { label: 'In Progress', value: countByStatus['IN_PROGRESS'] ?? 0, color: 'text-purple-600' },
    { label: 'Completed', value: countByStatus['COMPLETED'] ?? 0, color: 'text-green-600' },
  ]

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back, {session.user.name?.split(' ')[0]}
          </p>
        </div>
        {isManager && (
          <div className="flex gap-3">
            <RunAllocatorButton />
            <Link href="/jobs/new" className="btn-primary">
              + New Job
            </Link>
          </div>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="card p-5">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{card.label}</p>
            <p className={`text-3xl font-bold mt-1 ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Pending Approvals */}
      {isManager && (
        <section>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Pending Approvals
            {pendingApprovals.length > 0 && (
              <span className="ml-2 badge bg-amber-100 text-amber-700">{pendingApprovals.length}</span>
            )}
          </h2>

          {pendingApprovals.length === 0 ? (
            <div className="card p-8 text-center text-gray-400 text-sm">
              No allocations awaiting approval.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingApprovals.map((allocation) => (
                <div key={allocation.id} className="card p-5 flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="font-medium text-gray-900">{allocation.job.title}</span>
                      <PriorityBadge priority={allocation.job.priority} />
                    </div>
                    <p className="text-sm text-gray-500">
                      Suggested assignee:{' '}
                      <span className="font-medium text-gray-700">
                        {allocation.teamMember.user.name ?? allocation.teamMember.user.email}
                      </span>
                      {' · '}
                      Due {format(new Date(allocation.job.dueDate), 'dd MMM yyyy')}
                      {' · '}
                      {allocation.job.estimatedHours}h estimated
                    </p>
                  </div>
                  <ApprovalActions allocationId={allocation.id} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Team Workload */}
      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Team Workload</h2>
        {teamMembers.length === 0 ? (
          <div className="card p-8 text-center text-gray-400 text-sm">
            No team members yet. {isManager && <Link href="/team" className="text-brand-600 hover:underline">Add team members →</Link>}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {teamMembers.map((member) => {
              const hours = member.allocations.reduce((s, a) => s + a.job.estimatedHours, 0)
              const pct = Math.min(100, Math.round((hours / member.weeklyCapacity) * 100))
              const barColor = pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-400' : 'bg-green-500'
              return (
                <div key={member.id} className="card p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-bold">
                      {(member.user.name ?? member.user.email ?? 'U')[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {member.user.name ?? member.user.email}
                      </p>
                      <p className="text-xs text-gray-400">{hours}h / {member.weeklyCapacity}h capacity</p>
                    </div>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div className={`${barColor} h-2 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{pct}% utilised</p>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

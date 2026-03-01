import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import TeamMemberRow from './TeamMemberRow'

export const dynamic = 'force-dynamic'

export default async function TeamPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/auth/signin')

  const isManager = session.user.role === 'MANAGER'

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

  const membersWithWorkload = members.map((m) => ({
    ...m,
    currentWorkloadHours: m.allocations.reduce((s, a) => s + a.job.estimatedHours, 0),
  }))

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Team</h1>
        <p className="text-sm text-gray-500 mt-1">
          {isManager
            ? 'Manage capacity, skills, and roles for each team member.'
            : 'Current team workload.'}
        </p>
      </div>

      {members.length === 0 ? (
        <div className="card p-10 text-center text-gray-400 text-sm">
          No team members yet. Team members appear here after they sign in for the first time.
        </div>
      ) : (
        <div className="card divide-y divide-gray-100">
          {membersWithWorkload.map((member) => (
            <TeamMemberRow key={member.id} member={member} isManager={isManager} />
          ))}
        </div>
      )}
    </div>
  )
}

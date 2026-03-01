import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import PriorityBadge from '@/components/PriorityBadge'
import StatusBadge from '@/components/StatusBadge'
import { format } from 'date-fns'
import JobActions from './JobActions'

export const dynamic = 'force-dynamic'

export default async function JobsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/auth/signin')

  const isManager = session.user.role === 'MANAGER'

  const jobs = await prisma.job.findMany({
    include: {
      allocation: { include: { teamMember: { include: { user: true } } } },
    },
    orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }],
  })

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
          <p className="text-sm text-gray-500 mt-1">{jobs.length} total jobs</p>
        </div>
        {isManager && (
          <Link href="/jobs/new" className="btn-primary">
            + New Job
          </Link>
        )}
      </div>

      {jobs.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-gray-400 text-sm mb-4">No jobs yet.</p>
          {isManager && (
            <Link href="/jobs/new" className="btn-primary">
              Create your first job
            </Link>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Job</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Priority</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Due</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Hours</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Assigned To</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Status</th>
                {isManager && <th className="px-5 py-3" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {jobs.map((job) => {
                const assignee = job.allocation?.teamMember?.user
                const allocStatus = job.allocation?.status
                return (
                  <tr key={job.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">{job.title}</p>
                      {job.description && (
                        <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{job.description}</p>
                      )}
                      {job.source === 'API' && (
                        <span className="badge bg-gray-100 text-gray-500 mt-1">via API</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <PriorityBadge priority={job.priority} />
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {format(new Date(job.dueDate), 'dd MMM yyyy')}
                    </td>
                    <td className="px-5 py-4 text-gray-600">{job.estimatedHours}h</td>
                    <td className="px-5 py-4">
                      {assignee ? (
                        <div>
                          <p className="text-gray-900">{assignee.name ?? assignee.email}</p>
                          {allocStatus && (
                            <StatusBadge status={allocStatus} />
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={job.status} />
                    </td>
                    {isManager && (
                      <td className="px-5 py-4">
                        <JobActions jobId={job.id} />
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

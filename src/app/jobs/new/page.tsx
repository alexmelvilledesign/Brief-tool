import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import NewJobForm from './NewJobForm'

export default async function NewJobPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/auth/signin')
  if (session.user.role !== 'MANAGER') redirect('/dashboard')

  return (
    <div className="max-w-xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">New Job</h1>
        <p className="text-sm text-gray-500 mt-1">
          The job will be automatically allocated to the team member with the most available capacity.
        </p>
      </div>
      <div className="card p-6">
        <NewJobForm />
      </div>
    </div>
  )
}

import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import ApiKeyManager from './ApiKeyManager'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/auth/signin')
  if (session.user.role !== 'MANAGER') redirect('/dashboard')

  const apiKeys = await prisma.apiKey.findMany({
    select: { id: true, name: true, active: true, lastUsedAt: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings & API Keys</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage API keys for programmatic job ingestion (e.g. brief automation).
        </p>
      </div>

      <section className="card p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900">API Keys</h2>
          <p className="text-sm text-gray-500 mt-1">
            Use these keys to submit jobs via <code className="bg-gray-100 rounded px-1 py-0.5 text-xs">POST /api/ingest</code> with the header{' '}
            <code className="bg-gray-100 rounded px-1 py-0.5 text-xs">Authorization: Bearer &lt;key&gt;</code>.
            The raw key is only shown once on creation.
          </p>
        </div>

        <ApiKeyManager initialKeys={apiKeys} />

        {apiKeys.length > 0 && (
          <table className="w-full text-sm mt-4">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left pb-2 text-xs text-gray-500 font-medium">Name</th>
                <th className="text-left pb-2 text-xs text-gray-500 font-medium">Status</th>
                <th className="text-left pb-2 text-xs text-gray-500 font-medium">Last used</th>
                <th className="text-left pb-2 text-xs text-gray-500 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {apiKeys.map((k) => (
                <tr key={k.id}>
                  <td className="py-3 font-medium text-gray-800">{k.name}</td>
                  <td className="py-3">
                    <span className={`badge ${k.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {k.active ? 'Active' : 'Revoked'}
                    </span>
                  </td>
                  <td className="py-3 text-gray-500">
                    {k.lastUsedAt ? format(new Date(k.lastUsedAt), 'dd MMM yyyy') : 'Never'}
                  </td>
                  <td className="py-3 text-gray-500">{format(new Date(k.createdAt), 'dd MMM yyyy')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card p-6 space-y-3">
        <h2 className="text-base font-semibold text-gray-900">Ingest endpoint reference</h2>
        <pre className="bg-gray-900 text-green-300 rounded-lg p-4 text-xs overflow-x-auto whitespace-pre">{`POST /api/ingest
Authorization: Bearer bt_<your-api-key>
Content-Type: application/json

{
  "title": "Homepage redesign",
  "description": "Full page redesign based on new brand guidelines",
  "dueDate": "2026-04-15",
  "priority": "HIGH",       // LOW | MEDIUM | HIGH | URGENT
  "estimatedHours": 24
}`}</pre>
        <p className="text-xs text-gray-400">
          On success the job is created and auto-allocated. The manager will see a pending approval on the dashboard.
        </p>
      </section>
    </div>
  )
}

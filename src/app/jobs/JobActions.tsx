'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function JobActions({ jobId }: { jobId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function deleteJob() {
    if (!confirm('Delete this job? This cannot be undone.')) return
    setLoading(true)
    await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' })
    setLoading(false)
    router.refresh()
  }

  return (
    <button
      onClick={deleteJob}
      disabled={loading}
      className="btn-ghost text-red-500 hover:text-red-700 hover:bg-red-50 py-1 px-2 text-xs"
    >
      {loading ? '…' : 'Delete'}
    </button>
  )
}

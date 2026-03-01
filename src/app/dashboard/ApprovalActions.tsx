'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function ApprovalActions({ allocationId }: { allocationId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null)

  async function act(status: 'APPROVED' | 'REJECTED') {
    setLoading(status === 'APPROVED' ? 'approve' : 'reject')
    await fetch(`/api/allocations/${allocationId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setLoading(null)
    router.refresh()
  }

  return (
    <div className="flex gap-2 shrink-0">
      <button
        onClick={() => act('APPROVED')}
        disabled={loading !== null}
        className="btn-primary py-1.5 px-3 text-xs"
      >
        {loading === 'approve' ? '…' : 'Approve'}
      </button>
      <button
        onClick={() => act('REJECTED')}
        disabled={loading !== null}
        className="btn-secondary py-1.5 px-3 text-xs"
      >
        {loading === 'reject' ? '…' : 'Reject'}
      </button>
    </div>
  )
}

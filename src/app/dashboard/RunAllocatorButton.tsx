'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function RunAllocatorButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  async function run() {
    setLoading(true)
    setResult(null)
    const res = await fetch('/api/allocate', { method: 'POST' })
    const data = await res.json()
    setResult(data.message ?? 'Done')
    setLoading(false)
    router.refresh()
  }

  return (
    <div className="flex items-center gap-2">
      {result && <span className="text-xs text-gray-500">{result}</span>}
      <button onClick={run} disabled={loading} className="btn-secondary">
        {loading ? 'Allocating…' : '⚡ Run Allocator'}
      </button>
    </div>
  )
}

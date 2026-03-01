'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface ApiKey {
  id: string
  name: string
  active: boolean
  lastUsedAt: Date | string | null
  createdAt: Date | string
}

export default function ApiKeyManager({ initialKeys }: { initialKeys: ApiKey[] }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [newKey, setNewKey] = useState<string | null>(null)
  const [revoking, setRevoking] = useState<string | null>(null)

  async function createKey() {
    if (!name.trim()) return
    setLoading(true)
    setNewKey(null)
    const res = await fetch('/api/api-keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    const data = await res.json()
    setNewKey(data.key)
    setName('')
    setLoading(false)
    router.refresh()
  }

  async function revokeKey(id: string) {
    if (!confirm('Revoke this API key? Any services using it will lose access.')) return
    setRevoking(id)
    await fetch(`/api/api-keys?id=${id}`, { method: 'DELETE' })
    setRevoking(null)
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Key name (e.g. Brief Ingestion Pipeline)"
          className="input flex-1"
          onKeyDown={(e) => e.key === 'Enter' && createKey()}
        />
        <button onClick={createKey} disabled={loading || !name.trim()} className="btn-primary">
          {loading ? 'Creating…' : 'Create Key'}
        </button>
      </div>

      {newKey && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <p className="text-sm font-medium text-amber-800 mb-1">
            Copy this key now — it won't be shown again.
          </p>
          <code className="text-xs break-all text-amber-900 bg-amber-100 rounded px-2 py-1 block">
            {newKey}
          </code>
        </div>
      )}

      {initialKeys.filter((k) => k.active).length > 0 && (
        <div className="space-y-1 pt-1">
          {initialKeys
            .filter((k) => k.active)
            .map((k) => (
              <div key={k.id} className="flex items-center justify-between py-1.5">
                <span className="text-sm text-gray-700">{k.name}</span>
                <button
                  onClick={() => revokeKey(k.id)}
                  disabled={revoking === k.id}
                  className="btn-ghost text-red-500 hover:text-red-700 hover:bg-red-50 py-1 px-2 text-xs"
                >
                  {revoking === k.id ? '…' : 'Revoke'}
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  )
}

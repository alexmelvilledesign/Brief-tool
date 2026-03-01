'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const

export default function NewJobForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(null)

    const form = e.currentTarget
    const data = {
      title: (form.elements.namedItem('title') as HTMLInputElement).value,
      description: (form.elements.namedItem('description') as HTMLTextAreaElement).value,
      dueDate: (form.elements.namedItem('dueDate') as HTMLInputElement).value,
      priority: (form.elements.namedItem('priority') as HTMLSelectElement).value,
      estimatedHours: (form.elements.namedItem('estimatedHours') as HTMLInputElement).value,
    }

    const res = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })

    if (!res.ok) {
      const err = await res.json()
      setError(err.error ?? 'Something went wrong')
      setLoading(false)
      return
    }

    const { job, allocationResult } = await res.json()
    const assignee =
      allocationResult?.allocated?.[0]?.assigneeName ?? 'No team member available'
    setSuccess(`Job created and allocated to ${assignee}. Awaiting your approval.`)
    setLoading(false)
    form.reset()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="title" className="label">Job title *</label>
        <input id="title" name="title" type="text" required className="input" placeholder="e.g. Homepage redesign" />
      </div>

      <div>
        <label htmlFor="description" className="label">Description</label>
        <textarea
          id="description"
          name="description"
          rows={3}
          className="input resize-none"
          placeholder="Brief details about the work required…"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="dueDate" className="label">Due date *</label>
          <input id="dueDate" name="dueDate" type="date" required className="input" />
        </div>

        <div>
          <label htmlFor="estimatedHours" className="label">Estimated hours *</label>
          <input
            id="estimatedHours"
            name="estimatedHours"
            type="number"
            min="0.5"
            step="0.5"
            required
            className="input"
            placeholder="8"
          />
        </div>
      </div>

      <div>
        <label htmlFor="priority" className="label">Priority</label>
        <select id="priority" name="priority" className="input" defaultValue="MEDIUM">
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
          ))}
        </select>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-4 py-2">{error}</p>
      )}

      {success && (
        <div className="text-sm text-green-700 bg-green-50 rounded-lg px-4 py-3">
          <p className="font-medium">Job created successfully</p>
          <p>{success}</p>
          <button
            type="button"
            onClick={() => router.push('/dashboard')}
            className="mt-2 text-green-700 underline hover:no-underline"
          >
            Go to dashboard to approve →
          </button>
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Creating…' : 'Create Job'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="btn-secondary"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

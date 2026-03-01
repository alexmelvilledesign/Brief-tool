'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Member {
  id: string
  weeklyCapacity: number
  skills: string | null
  currentWorkloadHours: number
  user: {
    id: string
    name: string | null
    email: string | null
    role: string
    image: string | null
  }
}

export default function TeamMemberRow({
  member,
  isManager,
}: {
  member: Member
  isManager: boolean
}) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [capacity, setCapacity] = useState(member.weeklyCapacity)
  const [skills, setSkills] = useState(member.skills ?? '')
  const [role, setRole] = useState(member.user.role)
  const [saving, setSaving] = useState(false)

  const pct = Math.min(100, Math.round((member.currentWorkloadHours / member.weeklyCapacity) * 100))
  const barColor = pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-400' : 'bg-green-500'

  async function save() {
    setSaving(true)
    await fetch(`/api/team/${member.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weeklyCapacity: capacity, skills, role }),
    })
    setSaving(false)
    setEditing(false)
    router.refresh()
  }

  return (
    <div className="px-6 py-5">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-bold shrink-0">
          {(member.user.name ?? member.user.email ?? 'U')[0].toUpperCase()}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-medium text-gray-900">{member.user.name ?? member.user.email}</p>
            <span
              className={`badge ${
                member.user.role === 'MANAGER'
                  ? 'bg-brand-100 text-brand-700'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {member.user.role === 'MANAGER' ? 'Manager' : 'Team member'}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">{member.user.email}</p>

          {editing ? (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Weekly capacity (hours)</label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={capacity}
                    onChange={(e) => setCapacity(parseInt(e.target.value, 10))}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Role</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)} className="input">
                    <option value="TEAM_MEMBER">Team member</option>
                    <option value="MANAGER">Manager</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Skills (comma-separated)</label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  className="input"
                  placeholder="e.g. Branding, Motion, UX"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={save} disabled={saving} className="btn-primary py-1.5 px-3 text-xs">
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button onClick={() => setEditing(false)} className="btn-secondary py-1.5 px-3 text-xs">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2">
              {member.skills && (
                <p className="text-xs text-gray-500 mb-2">
                  Skills: <span className="text-gray-700">{member.skills}</span>
                </p>
              )}
              <div className="flex items-center gap-3">
                <div className="flex-1 max-w-xs">
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>{member.currentWorkloadHours}h allocated</span>
                    <span>{member.weeklyCapacity}h capacity</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div
                      className={`${barColor} h-1.5 rounded-full transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs text-gray-400">{pct}% utilised</span>
              </div>
            </div>
          )}
        </div>

        {isManager && !editing && (
          <button
            onClick={() => setEditing(true)}
            className="btn-ghost py-1.5 px-3 text-xs shrink-0"
          >
            Edit
          </button>
        )}
      </div>
    </div>
  )
}

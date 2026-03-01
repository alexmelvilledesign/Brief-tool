import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const VALID_ROLES = ['MANAGER', 'TEAM_MEMBER']

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const { weeklyCapacity, skills, role } = body

  const member = await prisma.teamMember.update({
    where: { id },
    data: {
      ...(weeklyCapacity !== undefined && { weeklyCapacity: parseInt(String(weeklyCapacity), 10) }),
      ...(skills !== undefined && { skills: String(skills).trim() }),
    },
    include: { user: true },
  })

  if (role !== undefined && VALID_ROLES.includes(role)) {
    await prisma.user.update({
      where: { id: member.userId },
      data: { role: String(role) },
    })
  }

  const updated = await prisma.teamMember.findUnique({
    where: { id },
    include: { user: true },
  })

  return NextResponse.json(updated)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  await prisma.teamMember.delete({ where: { id } })
  return NextResponse.json({ success: true })
}

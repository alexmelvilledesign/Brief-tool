import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { randomBytes } from 'crypto'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const keys = await prisma.apiKey.findMany({
    orderBy: { createdAt: 'desc' },
    // Never return the raw key after creation.
    select: { id: true, name: true, active: true, lastUsedAt: true, createdAt: true },
  })

  return NextResponse.json(keys)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  const { name } = body

  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 })

  const rawKey = `bt_${randomBytes(32).toString('hex')}`

  const apiKey = await prisma.apiKey.create({
    data: { name: String(name).trim(), key: rawKey },
  })

  // Return the raw key ONCE — it will never be retrievable again.
  return NextResponse.json({ ...apiKey, key: rawKey }, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })

  await prisma.apiKey.update({ where: { id }, data: { active: false } })
  return NextResponse.json({ success: true })
}

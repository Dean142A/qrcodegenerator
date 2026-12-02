// app/api/admin/qrcodes/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAdminFromCookies } from '@/lib/auth'
import { Prisma } from '@prisma/client'

async function requireAdmin() {
  const isAdmin = await getAdminFromCookies()
  if (!isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return null
}

export async function GET(request: NextRequest) {
  const authError = await requireAdmin()
  if (authError) return authError

  const page = Number(request.nextUrl.searchParams.get('page') || '1')
  const limit = 20
  const search = request.nextUrl.searchParams.get('search') || ''
  const filter = request.nextUrl.searchParams.get('filter') || 'all'

  const now = new Date()
  const where: Prisma.QrCodeWhereInput = {}

  if (search) {
    where.OR = [
      { originalUrl: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ]
  }

  if (filter === 'active') where.expiresAt = { gt: now }
  if (filter === 'expired') where.expiresAt = { lte: now }
  if (filter === 'blocked') where.isBlocked = true

  const [total, qrcodes] = await Promise.all([
    prisma.qrCode.count({ where }),
    prisma.qrCode.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        _count: { select: { clickEvents: true, reports: true } },
      },
    }),
  ])

  // Metrics
  const [totalCount, activeCount, expiredCount, blockedCount, totalClicks] = await Promise.all([
    prisma.qrCode.count(),
    prisma.qrCode.count({ where: { expiresAt: { gt: now }, isBlocked: false } }),
    prisma.qrCode.count({ where: { expiresAt: { lte: now } } }),
    prisma.qrCode.count({ where: { isBlocked: true } }),
    prisma.qrCode.aggregate({ _sum: { clicks: true } }),
  ])

  return NextResponse.json({
    qrcodes: qrcodes.map(qr => ({
      ...qr,
      isExpired: qr.expiresAt < now,
      clickCount: qr._count.clickEvents,
      reportCount: qr._count.reports,
    })),
    pagination: { total, page, pages: Math.ceil(total / limit) },
    metrics: {
      total: totalCount,
      active: activeCount,
      expired: expiredCount,
      blocked: blockedCount,
      totalClicks: totalClicks._sum.clicks || 0,
    },
  })
}

export async function PATCH(request: NextRequest) {
  const authError = await requireAdmin()
  if (authError) return authError

  const { id, action } = await request.json()

  if (action === 'block') {
    await prisma.qrCode.update({ where: { id }, data: { isBlocked: true } })
  } else if (action === 'unblock') {
    await prisma.qrCode.update({ where: { id }, data: { isBlocked: false } })
  } else if (action === 'delete') {
    await prisma.qrCode.delete({ where: { id } })
  }

  return NextResponse.json({ success: true })
}

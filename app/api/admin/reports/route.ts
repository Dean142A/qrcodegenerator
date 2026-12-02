// app/api/admin/reports/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAdminFromCookies } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const isAdmin = await getAdminFromCookies()
  if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const reports = await prisma.report.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      qr: { select: { originalUrl: true, slug: true, isBlocked: true } },
    },
  })

  return NextResponse.json({ reports })
}

export async function PATCH(request: NextRequest) {
  const isAdmin = await getAdminFromCookies()
  if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, status } = await request.json()
  await prisma.report.update({ where: { id }, data: { status } })
  return NextResponse.json({ success: true })
}

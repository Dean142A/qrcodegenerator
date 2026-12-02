// app/api/manage/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token')
  
  if (!token) {
    return NextResponse.json({ error: 'Token required' }, { status: 400 })
  }

  const qr = await prisma.qrCode.findUnique({
    where: { manageToken: token },
    include: {
      clickEvents: {
        orderBy: { createdAt: 'desc' },
        take: 100,
      },
      manageViews: {
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      _count: {
        select: { clickEvents: true, reports: true },
      },
    },
  })

  if (!qr) {
    return NextResponse.json({ error: 'QR code not found' }, { status: 404 })
  }

  // Log manage view
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] || '127.0.0.1'
  await prisma.manageViewEvent.create({
    data: { qrId: qr.id, ipAddress: ip },
  }).catch(console.error)

  // Build analytics
  const countryCounts: Record<string, number> = {}
  const deviceCounts: Record<string, number> = {}
  const browserCounts: Record<string, number> = {}
  const clicksByDay: Record<string, number> = {}

  for (const event of qr.clickEvents) {
    if (event.country) countryCounts[event.country] = (countryCounts[event.country] || 0) + 1
    if (event.device) deviceCounts[event.device] = (deviceCounts[event.device] || 0) + 1
    if (event.browser) browserCounts[event.browser] = (browserCounts[event.browser] || 0) + 1
    
    const day = event.createdAt.toISOString().split('T')[0]
    clicksByDay[day] = (clicksByDay[day] || 0) + 1
  }

  return NextResponse.json({
    id: qr.id,
    originalUrl: qr.originalUrl,
    slug: qr.slug,
    type: qr.type,
    clicks: qr.clicks,
    isBlocked: qr.isBlocked,
    expiresAt: qr.expiresAt,
    createdAt: qr.createdAt,
    isExpired: qr.expiresAt < new Date(),
    analytics: {
      totalClicks: qr._count.clickEvents,
      totalReports: qr._count.reports,
      byCountry: Object.entries(countryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([country, count]) => ({ country, count })),
      byDevice: Object.entries(deviceCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([device, count]) => ({ device, count })),
      byBrowser: Object.entries(browserCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([browser, count]) => ({ browser, count })),
      clicksByDay: Object.entries(clicksByDay)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-30)
        .map(([date, count]) => ({ date, count })),
      recentClicks: qr.clickEvents.slice(0, 10).map(e => ({
        country: e.country,
        device: e.device,
        browser: e.browser,
        createdAt: e.createdAt,
      })),
    },
  })
}

// app/r/[slug]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import UAParser from 'ua-parser-js'
import { lookupCountry } from '@/lib/geoip'

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { slug } = params

  const qr = await prisma.qrCode.findUnique({ where: { slug } })

  if (!qr) return NextResponse.redirect(new URL('/?error=not_found', request.url))
  if (qr.isBlocked) return NextResponse.redirect(new URL('/?error=blocked', request.url))
  if (qr.expiresAt < new Date()) return NextResponse.redirect(new URL('/?error=expired', request.url))

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1'
  const ua = request.headers.get('user-agent') || ''
  const parser = new UAParser(ua)
  const browser = parser.getBrowser().name || 'Unknown'
  const device = parser.getDevice().type || 'desktop'

  // Fire-and-forget: geo lookup + DB writes don't block the redirect
  ;(async () => {
    const country = await lookupCountry(ip)
    await Promise.all([
      prisma.clickEvent.create({
        data: { qrId: qr.id, ipAddress: ip, browser, device, country },
      }),
      prisma.qrCode.update({
        where: { id: qr.id },
        data: { clicks: { increment: 1 } },
      }),
    ])
  })().catch(console.error)

  return NextResponse.redirect(qr.originalUrl)
}

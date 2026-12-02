// app/api/generate/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { v4 as uuidv4 } from 'uuid'
import { prisma } from '@/lib/prisma'
import { generateQrBase64 } from '@/lib/qrGenerator'
import { queueManageEmail } from '@/lib/emailQueue'
import { checkRateLimit } from '@/lib/rateLimit'
import { isReservedSlug, getClientIp } from '@/lib/auth'

const generateSchema = z.object({
  url: z.string().url('Please enter a valid URL'),
  type: z.enum(['STATIC', 'DYNAMIC']),
  email: z.string().email('Please enter a valid email'),
  slug: z.string().min(4, 'Slug must be at least 4 characters').optional().nullable(),
  // format: future use for jpg/pdf conversion via sharp/pdf-lib — currently always returns PNG
  format: z.enum(['png', 'jpg', 'pdf']).default('png').optional(),
})

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    
    // Rate limiting
    const { allowed, remaining } = await checkRateLimit(ip)
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again in a minute.' },
        { status: 429, headers: { 'X-RateLimit-Remaining': String(remaining) } }
      )
    }

    const body = await request.json()
    const parsed = generateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const { url, type, email, slug, format: _format } = parsed.data
    // _format reserved for future jpg/pdf conversion via sharp/pdf-lib

    // Slugs only apply to Dynamic QR codes
    const effectiveSlug = type === 'DYNAMIC' ? slug : null

    // Validate custom slug
    if (effectiveSlug) {
      if (isReservedSlug(effectiveSlug)) {
        return NextResponse.json(
          { error: `"${effectiveSlug}" is a reserved slug. Please choose another.` },
          { status: 400 }
        )
      }

      const existing = await prisma.qrCode.findUnique({ where: { slug: effectiveSlug } })
      if (existing) {
        return NextResponse.json(
          { error: `Slug "${effectiveSlug}" is already taken. Please choose another.` },
          { status: 409 }
        )
      }
    }

    const baseUrl = process.env.BASE_URL || 'https://qr.deaostudios.cloud'
    const id = uuidv4()
    const manageToken = uuidv4()
    const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) // 60 days

    // Build the QR redirect URL
    const finalSlug = effectiveSlug || id
    const redirectUrl = type === 'DYNAMIC'
      ? `${baseUrl}/r/${finalSlug}`
      : `${baseUrl}/s/${id}`

    // Generate QR code image
    const qrBase64 = await generateQrBase64(redirectUrl)

    // Save to database
    const qrCode = await prisma.qrCode.create({
      data: {
        id,
        originalUrl: url,
        slug: type === 'DYNAMIC' ? finalSlug : null,
        type,
        manageToken,
        expiresAt,
        email,
        creatorIp: ip,
        userAgent: request.headers.get('user-agent') || undefined,
      },
    })

    // Queue email (non-blocking)
    queueManageEmail({
      to: email,
      qrId: id,
      manageToken,
      originalUrl: url,
      qrImageBase64: qrBase64,
      expiresAt,
      slug: type === 'DYNAMIC' ? finalSlug : undefined,
    }).catch(console.error)

    return NextResponse.json({
      success: true,
      id: qrCode.id,
      manageToken,
      redirectUrl,
      qrImageBase64: qrBase64,
      expiresAt: expiresAt.toISOString(),
      manageUrl: `${baseUrl}/manage/${manageToken}`,
    })
  } catch (error) {
    console.error('Generate error:', error)
    return NextResponse.json(
      { error: 'Failed to generate QR code. Please try again.' },
      { status: 500 }
    )
  }
}

// Slug uniqueness check
export async function GET(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get('slug')
  if (!slug) {
    return NextResponse.json({ error: 'Slug required' }, { status: 400 })
  }

  if (isReservedSlug(slug)) {
    return NextResponse.json({ available: false, reason: 'reserved' })
  }

  if (slug.length < 4) {
    return NextResponse.json({ available: false, reason: 'too_short' })
  }

  const existing = await prisma.qrCode.findUnique({ where: { slug } })
  return NextResponse.json({ available: !existing })
}

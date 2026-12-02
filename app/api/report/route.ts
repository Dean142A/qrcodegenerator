// app/api/report/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { queueReportEmail } from '@/lib/emailQueue'

const reportSchema = z.object({
  qrId: z.string().uuid(),
  reason: z.string().min(10, 'Please provide more detail about the abuse'),
  email: z.string().email().optional().nullable(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = reportSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    const { qrId, reason, email } = parsed.data

    const qr = await prisma.qrCode.findUnique({ where: { id: qrId } })
    if (!qr) {
      return NextResponse.json({ error: 'QR code not found' }, { status: 404 })
    }

    await prisma.report.create({
      data: { qrId, reason, email },
    })

    queueReportEmail({ qrId, reason, reporterEmail: email || undefined }).catch(console.error)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Report error:', error)
    return NextResponse.json({ error: 'Failed to submit report' }, { status: 500 })
  }
}

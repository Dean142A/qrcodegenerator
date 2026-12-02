// lib/emailQueue.ts
import { Queue, Worker } from 'bullmq'
import { Redis } from 'ioredis'
import nodemailer from 'nodemailer'

const EMAIL_QUEUE = 'email-queue'

// BullMQ requires dedicated connections - do NOT share with rate limiter or other clients
function createRedisConnection() {
  return new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  })
}

export const emailQueue = new Queue(EMAIL_QUEUE, {
  connection: createRedisConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
    removeOnFail: false,
  },
})

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

export function startEmailWorker() {
  const worker = new Worker(
    EMAIL_QUEUE,
    async (job) => {
      const { to, subject, html, attachments } = job.data
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to,
        subject,
        html,
        attachments: attachments || [],
      })
    },
    { connection: createRedisConnection() }
  )

  worker.on('completed', (job) => {
    console.log(`Email job ${job.id} completed`)
  })

  worker.on('failed', (job, err) => {
    console.error(`Email job ${job?.id} failed:`, err)
  })

  return worker
}

export async function queueManageEmail(params: {
  to: string
  qrId: string
  manageToken: string
  originalUrl: string
  qrImageBase64: string
  expiresAt: Date
  slug?: string
}) {
  const baseUrl = process.env.BASE_URL || 'https://qr.deaostudios.cloud'
  const manageUrl = `${baseUrl}/manage/${params.manageToken}`
  const reportUrl = `${baseUrl}/report/${params.qrId}`
  const expiryFormatted = params.expiresAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  // Escape HTML to prevent XSS in email body
  const escHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

  const safeUrl = escHtml(params.originalUrl)

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your QR Code is Ready</title>
</head>
<body style="margin:0;padding:0;background:#0e1117;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0e1117;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#161b22;border-radius:16px;overflow:hidden;border:1px solid #21262d;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0ba5ec,#00f5d4);padding:32px 40px;text-align:center;">
              <p style="margin:0;font-size:13px;font-weight:700;letter-spacing:3px;color:rgba(255,255,255,0.8);text-transform:uppercase;">Deao Studios</p>
              <h1 style="margin:8px 0 0;font-size:28px;font-weight:800;color:#fff;letter-spacing:-0.5px;">DEAO QR</h1>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <h2 style="margin:0 0 8px;font-size:24px;font-weight:700;color:#f0f6fc;">Your QR Code is Ready 🎉</h2>
              <p style="margin:0 0 32px;color:#8d95a3;font-size:15px;line-height:1.6;">
                Your QR code has been generated and is now live. Scan it or share the link below.
              </p>
              
              <!-- QR Preview -->
              <div style="text-align:center;margin:0 0 32px;">
                <div style="display:inline-block;background:#fff;padding:16px;border-radius:12px;">
                  <img src="cid:qrcode" alt="QR Code" width="180" height="180" style="display:block;" />
                </div>
              </div>

              <!-- URL -->
              <div style="background:#0d1117;border:1px solid #21262d;border-radius:8px;padding:16px;margin:0 0 24px;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:600;color:#6e7787;text-transform:uppercase;letter-spacing:1px;">Destination URL</p>
                <p style="margin:0;color:#58a6ff;font-size:14px;word-break:break-all;">${safeUrl}</p>
              </div>

              <!-- CTA Button -->
              <div style="text-align:center;margin:0 0 32px;">
                <a href="${manageUrl}" style="display:inline-block;background:linear-gradient(135deg,#0ba5ec,#00f5d4);color:#0e1117;text-decoration:none;padding:14px 32px;border-radius:8px;font-weight:700;font-size:15px;">
                  Manage Your QR Code →
                </a>
              </div>

              <!-- Expiry notice -->
              <div style="background:#1c2128;border:1px solid #30363d;border-radius:8px;padding:16px;margin:0 0 32px;">
                <p style="margin:0;color:#8d95a3;font-size:13px;">
                  ⏳ <strong style="color:#e6edf3;">Expires on ${expiryFormatted}</strong> — After expiry, this QR code will stop working.
                </p>
              </div>

              <!-- Footer links -->
              <p style="margin:0;text-align:center;font-size:13px;color:#6e7786;">
                <a href="${reportUrl}" style="color:#6e7786;text-decoration:underline;">Report abuse</a>
                &nbsp;·&nbsp;
                <a href="https://deaostudios.cloud" style="color:#6e7786;text-decoration:underline;">Visit Deao Studios</a>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#0d1117;padding:20px 40px;border-top:1px solid #21262d;text-align:center;">
              <p style="margin:0;font-size:12px;color:#484f5c;">
                © ${new Date().getFullYear()} Deao Studios · Free QR Code Generator
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `

  await emailQueue.add('manage-email', {
    to: params.to,
    subject: 'Your QR Code is Ready — Deao QR',
    html,
    attachments: [
      {
        filename: 'qrcode.png',
        content: params.qrImageBase64,
        encoding: 'base64',
        cid: 'qrcode',
      },
    ],
  })
}

export async function queueReportEmail(params: {
  qrId: string
  reason: string
  reporterEmail?: string
}) {
  const baseUrl = process.env.BASE_URL || 'https://qr.deaostudios.cloud'
  const adminUrl = `${baseUrl}/admin/dashboard`

  const escHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

  const html = `
    <div style="font-family:sans-serif;padding:24px;">
      <h2>🚨 New Abuse Report</h2>
      <p><strong>QR ID:</strong> ${escHtml(params.qrId)}</p>
      <p><strong>Reason:</strong> ${escHtml(params.reason)}</p>
      <p><strong>Reporter Email:</strong> ${params.reporterEmail ? escHtml(params.reporterEmail) : 'Anonymous'}</p>
      <a href="${adminUrl}">View in Admin Dashboard →</a>
    </div>
  `

  await emailQueue.add('report-email', {
    to: process.env.REPORT_EMAIL,
    subject: `🚨 Abuse Report for QR ${params.qrId}`,
    html,
  })
}

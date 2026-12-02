'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function ReportPage({ params }: { params: { qrId: string } }) {
  const [reason, setReason] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrId: params.qrId, reason, email: email || null }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSuccess(true)
    } catch (err: any) {
      setError(err.message || 'Failed to submit report')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid-bg flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5 text-3xl"
            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
            🚩
          </div>
          <h1 className="text-3xl font-display font-bold mb-2" style={{ fontWeight: 800 }}>Report Abuse</h1>
          <p className="text-sm" style={{ color: '#5a6a7e' }}>
            Help us keep Deao QR safe. We review all reports within 24 hours.
          </p>
        </div>

        {success ? (
          <div className="p-8 rounded-2xl text-center" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
            <div className="text-4xl mb-4">✅</div>
            <h2 className="text-xl font-display font-bold mb-2">Report Submitted</h2>
            <p className="text-sm mb-6" style={{ color: '#5a6a7e' }}>
              Thank you. Our team will review this QR code shortly.
            </p>
            <Link href="/" className="btn-primary px-6 py-3 rounded-xl inline-block text-sm">
              ← Back to Generator
            </Link>
          </div>
        ) : (
          <div className="p-8 rounded-2xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>
                  Reason for report <span style={{ color: '#f87171' }}>*</span>
                </label>
                <textarea
                  required
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder="Describe the abuse (e.g. phishing, malware, spam...)"
                  rows={4}
                  className="input-field w-full px-4 py-3 rounded-xl text-sm resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>
                  Your email <span style={{ color: '#5a6a7e' }}>(optional)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field w-full px-4 py-3 rounded-xl text-sm font-mono"
                />
              </div>

              {error && (
                <div className="px-4 py-3 rounded-xl text-sm"
                  style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}>
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading}
                className="w-full py-3.5 rounded-xl text-sm font-medium transition-all disabled:opacity-50"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}>
                {loading ? 'Submitting...' : 'Submit Report'}
              </button>
            </form>
          </div>
        )}

        <div className="text-center mt-6">
          <Link href="/" className="text-sm font-mono" style={{ color: '#5a6a7e' }}>
            ← Back to Generator
          </Link>
        </div>
      </div>
    </div>
  )
}

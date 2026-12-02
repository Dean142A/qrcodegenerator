'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
// Note: next/image not used here since QR images are base64 data URIs

type QrType = 'DYNAMIC' | 'STATIC'
type Format = 'png' | 'jpg' | 'pdf'
type Step = 'form' | 'success'

interface GenerateResult {
  id: string
  manageToken: string
  redirectUrl: string
  qrImageBase64: string
  expiresAt: string
  manageUrl: string
}

export default function HomePage() {
  const [url, setUrl] = useState('')
  const [email, setEmail] = useState('')
  const [type, setType] = useState<QrType>('DYNAMIC')
  const [format, setFormat] = useState<Format>('png')
  const [slug, setSlug] = useState('')
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'reserved' | 'short'>('idle')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [step, setStep] = useState<Step>('form')
  const [result, setResult] = useState<GenerateResult | null>(null)
  const [copied, setCopied] = useState(false)
  const slugTimeout = useRef<NodeJS.Timeout>()

  // Check URL params for errors
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const err = params.get('error')
    if (err === 'not_found') setError('QR code not found.')
    if (err === 'expired') setError('This QR code has expired.')
    if (err === 'blocked') setError('This QR code has been blocked for abuse.')
  }, [])

  // Slug uniqueness check (debounced)
  useEffect(() => {
    if (!slug || type !== 'DYNAMIC') {
      setSlugStatus('idle')
      return
    }

    if (slug.length < 4) {
      setSlugStatus('short')
      return
    }

    setSlugStatus('checking')
    clearTimeout(slugTimeout.current)
    slugTimeout.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/generate?slug=${encodeURIComponent(slug)}`)
        const data = await res.json()
        if (!data.available) {
          setSlugStatus(data.reason === 'reserved' ? 'reserved' : 'taken')
        } else {
          setSlugStatus('available')
        }
      } catch {
        setSlugStatus('idle')
      }
    }, 500)

    return () => clearTimeout(slugTimeout.current)
  }, [slug, type])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          email,
          type,
          format,
          slug: type === 'DYNAMIC' && slug ? slug : null,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to generate QR code')
        return
      }

      setResult(data)
      setStep('success')
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const downloadQR = () => {
    if (!result) return
    const link = document.createElement('a')
    link.href = `data:image/png;base64,${result.qrImageBase64}`
    link.download = `deao-qr-${result.id.slice(0, 8)}.png`
    link.click()
  }

  const copyUrl = async (text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const slugStatusInfo = {
    idle: null,
    checking: { color: 'text-yellow-400', msg: 'Checking...' },
    available: { color: 'text-emerald-400', msg: '✓ Available' },
    taken: { color: 'text-red-400', msg: '✗ Already taken' },
    reserved: { color: 'text-orange-400', msg: '✗ Reserved slug' },
    short: { color: 'text-yellow-400', msg: 'Min. 4 characters' },
  }

  return (
    <div className="min-h-screen grid-bg relative">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-[#1e2a38]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #00e5c3, #2d9cdb)' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="8" height="8" rx="1" fill="#080c10" />
                <rect x="13" y="3" width="8" height="8" rx="1" fill="#080c10" />
                <rect x="3" y="13" width="8" height="8" rx="1" fill="#080c10" />
                <rect x="5" y="5" width="4" height="4" rx="0.5" fill="#00e5c3" />
                <rect x="15" y="5" width="4" height="4" rx="0.5" fill="#00e5c3" />
                <rect x="5" y="15" width="4" height="4" rx="0.5" fill="#00e5c3" />
                <rect x="15" y="15" width="2" height="2" fill="#080c10" />
                <rect x="19" y="15" width="2" height="2" fill="#080c10" />
                <rect x="15" y="19" width="2" height="2" fill="#080c10" />
                <rect x="19" y="19" width="2" height="2" fill="#080c10" />
              </svg>
            </div>
            <span className="font-display font-800 text-lg tracking-tight whitespace-nowrap" style={{ fontWeight: 800 }}>
              DEAO <span className="gradient-text">QR</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs font-mono px-3 py-1 rounded-full border whitespace-nowrap"
              style={{ color: '#00e5c3', borderColor: 'rgba(0,229,195,0.3)', background: 'rgba(0,229,195,0.05)' }}>
              FREE FOREVER
            </span>
            <a href="https://deaostudios.cloud" target="_blank" rel="noopener noreferrer"
              className="text-sm font-medium transition-colors whitespace-nowrap"
              style={{ color: '#5a6a7e' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#e8edf4')}
              onMouseLeave={e => (e.currentTarget.style.color = '#5a6a7e')}>
              Deao Studios ↗
            </a>
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-20 px-6">
        <div className="max-w-6xl mx-auto">
          {step === 'form' ? (
            <>
              {/* Hero */}
              <div className="text-center mb-16 pt-8">
                <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full text-xs font-mono font-medium"
                  style={{ border: '1px solid rgba(0,229,195,0.2)', color: '#00e5c3', background: 'rgba(0,229,195,0.04)' }}>
                  <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#00e5c3' }} />
                  No account required. 100% free.
                </div>

                <h1 className="text-4xl sm:text-5xl md:text-6xl font-display mb-5 leading-tight tracking-tight animate-fade-up"
                  style={{ fontWeight: 800 }}>
                  Create a <span className="gradient-text">QR code</span> in seconds
                </h1>
                <p className="text-base md:text-lg max-w-lg mx-auto animate-fade-up stagger-2"
                  style={{ color: '#8fa0b5', lineHeight: 1.6 }}>
                  Static or dynamic QR codes with real-time analytics, custom slugs, and 60-day tracking. Built by Deao Studios.
                </p>
              </div>

              {/* Feature pills */}
              <div className="flex flex-wrap justify-center gap-2 mb-14 animate-fade-up stagger-3">
                {['Dynamic redirects', 'Custom slugs', 'Click analytics', 'Email manage link', '60-day lifetime', 'PNG download'].map(f => (
                  <span key={f} className="px-3 py-1 rounded-full text-xs font-mono"
                    style={{ background: '#0e1420', border: '1px solid #1e2a38', color: '#8fa0b5' }}>
                    {f}
                  </span>
                ))}
              </div>

              {/* Main form card */}
              <div className="max-w-2xl mx-auto animate-fade-up stagger-4">
                <div className="rounded-2xl overflow-hidden" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
                  {/* Card header */}
                  <div className="px-8 pt-8 pb-6 border-b" style={{ borderColor: '#1e2a38' }}>
                    <h2 className="text-xl font-display font-bold text-white">Create your QR code</h2>
                    <p className="text-sm mt-1" style={{ color: '#5a6a7e' }}>Fill in the details below and get your code in seconds</p>
                  </div>

                  <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    {/* URL Input */}
                    <div className="space-y-2">
                      <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>
                        Destination URL <span style={{ color: '#00e5c3' }}>*</span>
                      </label>
                      <div className="gradient-border rounded-xl">
                        <input
                          type="url"
                          required
                          value={url}
                          onChange={e => setUrl(e.target.value)}
                          placeholder="https://your-website.com"
                          className="input-field w-full px-4 py-3.5 rounded-xl text-sm font-mono"
                        />
                      </div>
                    </div>

                    {/* Type selector */}
                    <div className="space-y-2">
                      <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>
                        QR Type
                      </label>
                      <div className="grid grid-cols-2 gap-3">
                        {(['DYNAMIC', 'STATIC'] as QrType[]).map(t => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setType(t)}
                            className="py-3 px-4 rounded-xl text-sm font-medium transition-all text-left"
                            style={type === t ? {
                              background: 'rgba(0,229,195,0.1)',
                              border: '1px solid rgba(0,229,195,0.4)',
                              color: '#00e5c3',
                            } : {
                              background: '#131a24',
                              border: '1px solid #1e2a38',
                              color: '#5a6a7e',
                            }}>
                            <div className="font-semibold">{t === 'DYNAMIC' ? '⚡ Dynamic' : '🔒 Static'}</div>
                            <div className="text-xs mt-0.5 opacity-70">
                              {t === 'DYNAMIC' ? 'Redirect URL can change. Analytics included.' : 'URL baked into QR. Cannot be changed.'}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Custom slug - only for dynamic */}
                    {type === 'DYNAMIC' && (
                      <div className="space-y-2">
                        <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>
                          Custom slug <span style={{ color: '#5a6a7e' }}>(optional, min. 4 chars)</span>
                        </label>
                        <div className="flex items-center gap-0 gradient-border rounded-xl">
                          <span className="px-3 py-3.5 text-sm font-mono flex-shrink-0 rounded-l-xl"
                            style={{ background: '#131a24', color: '#5a6a7e', borderRight: '1px solid #1e2a38' }}>
                            /r/
                          </span>
                          <input
                            type="text"
                            value={slug}
                            onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                            placeholder="my-link"
                            className="input-field flex-1 px-4 py-3.5 text-sm font-mono rounded-r-xl"
                            style={{ borderLeft: 'none' }}
                          />
                        </div>
                        {slugStatus !== 'idle' && slugStatusInfo[slugStatus] && (
                          <p className={`text-xs font-mono ${slugStatusInfo[slugStatus]!.color}`}>
                            {slugStatusInfo[slugStatus]!.msg}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Format */}
                    <div className="space-y-2">
                      <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>
                        Download format
                      </label>
                      <div className="flex gap-2">
                        {(['png', 'jpg', 'pdf'] as Format[]).map(f => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setFormat(f)}
                            className="flex-1 py-2.5 rounded-lg text-sm font-mono font-medium transition-all uppercase tracking-wider"
                            style={format === f ? {
                              background: 'rgba(0,229,195,0.1)',
                              border: '1px solid rgba(0,229,195,0.4)',
                              color: '#00e5c3',
                            } : {
                              background: '#131a24',
                              border: '1px solid #1e2a38',
                              color: '#5a6a7e',
                            }}>
                            {f}
                          </button>
                        ))}
                      </div>
                      {format !== 'png' && (
                        <p className="text-xs" style={{ color: '#5a6a7e' }}>
                          Downloads are PNG images for now. JPG and PDF are not available yet.
                        </p>
                      )}
                    </div>

                    {/* Email */}
                    <div className="space-y-2">
                      <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>
                        Email <span style={{ color: '#00e5c3' }}>*</span>
                        <span className="ml-2 text-xs" style={{ color: '#5a6a7e' }}>We'll send your manage link here</span>
                      </label>
                      <div className="gradient-border rounded-xl">
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={e => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="input-field w-full px-4 py-3.5 rounded-xl text-sm font-mono"
                        />
                      </div>
                    </div>

                    {/* Error */}
                    {error && (
                      <div className="px-4 py-3 rounded-xl text-sm font-mono"
                        style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}>
                        {error}
                      </div>
                    )}

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={loading || slugStatus === 'taken' || slugStatus === 'reserved'}
                      className="btn-primary w-full py-4 rounded-xl text-base disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none">
                      {loading ? (
                        <span className="flex items-center justify-center gap-3">
                          <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Generating...
                        </span>
                      ) : (
                        'Generate QR Code →'
                      )}
                    </button>

                    <p className="text-center text-xs" style={{ color: '#5a6a7e' }}>
                      By generating, you agree to our{' '}
                      <a href="#" style={{ color: '#8fa0b5', textDecoration: 'underline' }}>Terms of Service</a>.
                      QR codes expire after 60 days.
                    </p>
                  </form>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-6 max-w-xl mx-auto mt-16 animate-fade-up stagger-5">
                {[
                  { label: 'Generated', value: 'Free' },
                  { label: 'Expiry', value: '60 days' },
                  { label: 'Analytics', value: 'Included' },
                ].map(s => (
                  <div key={s.label} className="text-center">
                    <div className="text-2xl font-display font-bold gradient-text">{s.value}</div>
                    <div className="text-xs mt-1 font-mono" style={{ color: '#5a6a7e' }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            /* SUCCESS STATE */
            <div className="max-w-2xl mx-auto pt-8">
              <div className="text-center mb-10 animate-fade-up">
                <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-6"
                  style={{ background: 'rgba(0,229,195,0.1)', border: '1px solid rgba(0,229,195,0.3)' }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#00e5c3" strokeWidth="2.5"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </div>
                <h1 className="text-4xl font-display font-bold mb-3" style={{ fontWeight: 800 }}>
                  Your QR is <span className="gradient-text">ready!</span>
                </h1>
                <p className="text-base" style={{ color: '#5a6a7e' }}>
                  Check your email for the manage link. Your QR expires in 60 days.
                </p>
              </div>

              <div className="rounded-2xl overflow-hidden animate-fade-up stagger-2"
                style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
                {/* QR Preview */}
                <div className="p-8 flex justify-center border-b" style={{ borderColor: '#1e2a38' }}>
                  <div className="animate-float p-5 rounded-2xl" style={{ background: '#fff' }}>
                    <img
                      src={`data:image/png;base64,${result?.qrImageBase64}`}
                      alt="Your QR Code"
                      width={200}
                      height={200}
                      className="block"
                    />
                  </div>
                </div>

                <div className="p-8 space-y-5">
                  {/* Redirect URL */}
                  <div className="p-4 rounded-xl" style={{ background: '#131a24', border: '1px solid #1e2a38' }}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-mono mb-1" style={{ color: '#5a6a7e' }}>QR Redirect URL</p>
                        <p className="text-sm font-mono truncate" style={{ color: '#00e5c3' }}>{result?.redirectUrl}</p>
                      </div>
                      <button onClick={() => copyUrl(result?.redirectUrl || '')}
                        className="flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-mono transition-all"
                        style={{ background: copied ? 'rgba(0,229,195,0.1)' : '#1e2a38', color: copied ? '#00e5c3' : '#8fa0b5', border: '1px solid #243040' }}>
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>

                  {/* Manage link */}
                  <div className="p-4 rounded-xl" style={{ background: '#131a24', border: '1px solid #1e2a38' }}>
                    <p className="text-xs font-mono mb-1" style={{ color: '#5a6a7e' }}>Manage URL</p>
                    <a href={result?.manageUrl} className="text-sm font-mono break-all"
                      style={{ color: '#2d9cdb' }}>
                      {result?.manageUrl}
                    </a>
                  </div>

                  {/* Expiry */}
                  <div className="flex items-center gap-2 px-4 py-3 rounded-xl"
                    style={{ background: 'rgba(0,229,195,0.04)', border: '1px solid rgba(0,229,195,0.1)' }}>
                    <span style={{ color: '#00e5c3' }}>⏳</span>
                    <span className="text-sm" style={{ color: '#8fa0b5' }}>
                      Expires on <strong style={{ color: '#e8edf4' }}>
                        {result ? new Date(result.expiresAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : ''}
                      </strong>
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-2">
                    <button onClick={downloadQR}
                      className="btn-primary flex-1 py-3.5 rounded-xl text-sm">
                      ↓ Download QR
                    </button>
                    <Link href={result?.manageUrl || '#'}
                      className="flex-1 py-3.5 rounded-xl text-sm font-medium text-center transition-all"
                      style={{ background: '#131a24', border: '1px solid #1e2a38', color: '#e8edf4' }}>
                      View Analytics →
                    </Link>
                  </div>

                  <button onClick={() => { setStep('form'); setResult(null); setUrl(''); setSlug(''); setEmail('') }}
                    className="w-full py-3 text-sm font-mono transition-colors"
                    style={{ color: '#5a6a7e' }}
                    onMouseEnter={e => (e.currentTarget.style.color = '#e8edf4')}
                    onMouseLeave={e => (e.currentTarget.style.color = '#5a6a7e')}>
                    + Generate another QR code
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-8 px-6" style={{ borderColor: '#1e2a38' }}>
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm font-mono" style={{ color: '#5a6a7e' }}>
            © {new Date().getFullYear()} <a href="https://deaostudios.cloud" style={{ color: '#8fa0b5' }}>Deao Studios</a>. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-sm font-mono" style={{ color: '#5a6a7e' }}>
            <a href="/admin" style={{ color: '#5a6a7e' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#8fa0b5')}
              onMouseLeave={e => (e.currentTarget.style.color = '#5a6a7e')}>Admin</a>
            <a href="mailto:hello@deaostudios.cloud" style={{ color: '#5a6a7e' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#8fa0b5')}
              onMouseLeave={e => (e.currentTarget.style.color = '#5a6a7e')}>Contact</a>
          </div>
        </div>
      </footer>
    </div>
  )
}

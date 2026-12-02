'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Analytics {
  totalClicks: number
  totalReports: number
  byCountry: { country: string; count: number }[]
  byDevice: { device: string; count: number }[]
  byBrowser: { browser: string; count: number }[]
  clicksByDay: { date: string; count: number }[]
  recentClicks: { country: string | null; device: string | null; browser: string | null; createdAt: string }[]
}

interface QrData {
  id: string
  originalUrl: string
  slug: string | null
  type: string
  clicks: number
  isBlocked: boolean
  isExpired: boolean
  expiresAt: string
  createdAt: string
  analytics: Analytics
}

export default function ManagePage({ params }: { params: { token: string } }) {
  const [data, setData] = useState<QrData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`/api/manage?token=${params.token}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) setError(d.error)
        else setData(d)
      })
      .catch(() => setError('Failed to load data'))
      .finally(() => setLoading(false))
  }, [params.token])

  if (loading) {
    return (
      <div className="min-h-screen grid-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full mx-auto mb-4 animate-spin"
            style={{ border: '3px solid #1e2a38', borderTop: '3px solid #00e5c3' }} />
          <p className="font-mono text-sm" style={{ color: '#5a6a7e' }}>Loading your QR analytics...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen grid-bg flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-6">🔍</div>
          <h1 className="text-3xl font-display font-bold mb-3" style={{ fontWeight: 800 }}>Not Found</h1>
          <p className="mb-8" style={{ color: '#5a6a7e' }}>{error || 'QR code not found or token is invalid.'}</p>
          <Link href="/" className="btn-primary px-6 py-3 rounded-xl inline-block text-sm">
            ← Back to Generator
          </Link>
        </div>
      </div>
    )
  }

  const isExpired = data.isExpired
  const daysLeft = Math.max(0, Math.ceil((new Date(data.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
  const maxDayClicks = Math.max(...(data.analytics.clicksByDay.map(d => d.count) || [1]), 1)

  return (
    <div className="min-h-screen grid-bg">
      {/* Ambient */}
      <div className="fixed top-0 left-1/4 w-96 h-96 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(0,229,195,0.04) 0%, transparent 70%)', filter: 'blur(40px)' }} />

      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b" style={{ borderColor: '#1e2a38' }}>
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #00e5c3, #2d9cdb)' }}>
              <span className="text-xs font-bold text-black">QR</span>
            </div>
            <span className="font-display font-bold">DEAO QR</span>
          </Link>
          <div className="flex items-center gap-3">
            {data.isBlocked && (
              <span className="px-3 py-1 rounded-full text-xs font-mono"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}>
                BLOCKED
              </span>
            )}
            {isExpired && (
              <span className="px-3 py-1 rounded-full text-xs font-mono"
                style={{ background: 'rgba(234,179,8,0.1)', border: '1px solid rgba(234,179,8,0.2)', color: '#fbbf24' }}>
                EXPIRED
              </span>
            )}
            <Link href={`/report/${data.id}`}
              className="text-xs font-mono transition-colors px-3 py-1.5 rounded-lg"
              style={{ color: '#5a6a7e', border: '1px solid #1e2a38' }}>
              Report Abuse
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-16 px-6">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-10">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h1 className="text-3xl md:text-4xl font-display font-bold mb-2" style={{ fontWeight: 800 }}>
                  QR Analytics
                </h1>
                <p className="font-mono text-sm break-all" style={{ color: '#5a6a7e' }}>
                  → {data.originalUrl}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-mono"
                  style={isExpired
                    ? { background: 'rgba(234,179,8,0.1)', border: '1px solid rgba(234,179,8,0.2)', color: '#fbbf24' }
                    : { background: 'rgba(0,229,195,0.07)', border: '1px solid rgba(0,229,195,0.2)', color: '#00e5c3' }}>
                  {isExpired ? `Expired` : `${daysLeft} days left`}
                </span>
                <span className="text-xs font-mono" style={{ color: '#5a6a7e' }}>
                  {data.type} · {data.slug ? `/r/${data.slug}` : `Static`}
                </span>
              </div>
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total Clicks', value: data.analytics.totalClicks.toLocaleString(), icon: '👆', accent: '#00e5c3' },
              { label: 'Countries', value: data.analytics.byCountry.length.toString(), icon: '🌍', accent: '#2d9cdb' },
              { label: 'Devices', value: data.analytics.byDevice.length.toString(), icon: '📱', accent: '#7c6dff' },
              { label: 'Reports', value: data.analytics.totalReports.toString(), icon: '🚩', accent: '#f87171' },
            ].map(stat => (
              <div key={stat.label} className="p-5 rounded-2xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
                <div className="text-2xl mb-2">{stat.icon}</div>
                <div className="text-3xl font-display font-bold" style={{ color: stat.accent, fontWeight: 800 }}>
                  {stat.value}
                </div>
                <div className="text-xs font-mono mt-1" style={{ color: '#5a6a7e' }}>{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Clicks over time */}
          {data.analytics.clicksByDay.length > 0 && (
            <div className="p-6 rounded-2xl mb-6" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
              <h3 className="text-sm font-mono font-medium mb-6" style={{ color: '#8fa0b5' }}>CLICKS OVER TIME (LAST 30 DAYS)</h3>
              <div className="flex items-end gap-1 h-32">
                {data.analytics.clicksByDay.slice(-30).map((d, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1">
                    <div
                      className="w-full rounded-sm transition-all"
                      style={{
                        height: `${(d.count / maxDayClicks) * 100}%`,
                        minHeight: d.count > 0 ? '4px' : '0',
                        background: 'linear-gradient(to top, #00e5c3, #2d9cdb)',
                        opacity: 0.8,
                      }}
                      title={`${d.date}: ${d.count} clicks`}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-3 text-xs font-mono" style={{ color: '#5a6a7e' }}>
                <span>{data.analytics.clicksByDay[0]?.date || ''}</span>
                <span>{data.analytics.clicksByDay[data.analytics.clicksByDay.length - 1]?.date || ''}</span>
              </div>
            </div>
          )}

          {/* Country + Device breakdown */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            {/* Countries */}
            <div className="p-6 rounded-2xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
              <h3 className="text-sm font-mono font-medium mb-5" style={{ color: '#8fa0b5' }}>TOP COUNTRIES</h3>
              {data.analytics.byCountry.length === 0 ? (
                <p className="text-sm" style={{ color: '#5a6a7e' }}>No data yet</p>
              ) : (
                <div className="space-y-3">
                  {data.analytics.byCountry.map(c => {
                    const pct = Math.round((c.count / data.analytics.totalClicks) * 100)
                    return (
                      <div key={c.country}>
                        <div className="flex justify-between text-sm mb-1">
                          <span style={{ color: '#e8edf4' }}>{c.country || 'Unknown'}</span>
                          <span className="font-mono" style={{ color: '#5a6a7e' }}>{c.count} ({pct}%)</span>
                        </div>
                        <div className="h-1.5 rounded-full" style={{ background: '#131a24' }}>
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #00e5c3, #2d9cdb)' }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Devices + Browsers */}
            <div className="p-6 rounded-2xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
              <h3 className="text-sm font-mono font-medium mb-5" style={{ color: '#8fa0b5' }}>DEVICES & BROWSERS</h3>
              {data.analytics.byDevice.length === 0 ? (
                <p className="text-sm" style={{ color: '#5a6a7e' }}>No data yet</p>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-mono" style={{ color: '#5a6a7e' }}>Devices</p>
                    <div className="flex flex-wrap gap-2">
                      {data.analytics.byDevice.map(d => (
                        <span key={d.device} className="px-3 py-1 rounded-full text-xs font-mono"
                          style={{ background: '#131a24', border: '1px solid #1e2a38', color: '#8fa0b5' }}>
                          {d.device || 'desktop'} · {d.count}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-mono" style={{ color: '#5a6a7e' }}>Browsers</p>
                    <div className="flex flex-wrap gap-2">
                      {data.analytics.byBrowser.map(b => (
                        <span key={b.browser} className="px-3 py-1 rounded-full text-xs font-mono"
                          style={{ background: '#131a24', border: '1px solid #1e2a38', color: '#8fa0b5' }}>
                          {b.browser} · {b.count}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Recent clicks */}
          {data.analytics.recentClicks.length > 0 && (
            <div className="p-6 rounded-2xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
              <h3 className="text-sm font-mono font-medium mb-5" style={{ color: '#8fa0b5' }}>RECENT CLICKS</h3>
              <div className="space-y-2">
                {data.analytics.recentClicks.map((click, i) => (
                  <div key={i} className="flex items-center justify-between py-2 px-3 rounded-lg"
                    style={{ background: '#131a24' }}>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="font-mono text-xs" style={{ color: '#5a6a7e' }}>
                        {click.country || '🌐'} · {click.device || 'desktop'} · {click.browser || 'Unknown'}
                      </span>
                    </div>
                    <span className="text-xs font-mono" style={{ color: '#5a6a7e' }}>
                      {new Date(click.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 text-center">
            <Link href="/" className="inline-block text-sm font-mono transition-colors"
              style={{ color: '#5a6a7e' }}>
              ← Generate another QR code
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

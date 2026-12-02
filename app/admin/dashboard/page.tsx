'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface QrItem {
  id: string
  originalUrl: string
  slug: string | null
  type: string
  clicks: number
  email: string | null
  isBlocked: boolean
  isExpired: boolean
  createdAt: string
  expiresAt: string
  clickCount: number
  reportCount: number
}

interface Report {
  id: string
  qrId: string
  reason: string
  email: string | null
  status: string
  createdAt: string
  qr: { originalUrl: string; slug: string | null; isBlocked: boolean }
}

interface Metrics {
  total: number
  active: number
  expired: number
  blocked: number
  totalClicks: number
}

export default function AdminDashboard() {
  const router = useRouter()
  const [qrcodes, setQrcodes] = useState<QrItem[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [activeTab, setActiveTab] = useState<'qrcodes' | 'reports'>('qrcodes')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [qrRes, reportRes] = await Promise.all([
        fetch(`/api/admin/qrcodes?page=${page}&search=${encodeURIComponent(search)}&filter=${filter}`),
        fetch('/api/admin/reports'),
      ])

      if (qrRes.status === 401) {
        router.push('/admin/login')
        return
      }

      const qrData = await qrRes.json()
      const reportData = await reportRes.json()

      setQrcodes(qrData.qrcodes || [])
      setMetrics(qrData.metrics)
      setTotalPages(qrData.pagination?.pages || 1)
      setReports(reportData.reports || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [page, search, filter, router])

  useEffect(() => { fetchData() }, [fetchData])

  const action = async (id: string, act: string) => {
    await fetch('/api/admin/qrcodes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: act }),
    })
    await fetchData()
  }

  const updateReport = async (id: string, status: string) => {
    await fetch('/api/admin/reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    await fetchData()
  }

  const logout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' })
    router.push('/admin/login')
  }

  return (
    <div className="min-h-screen" style={{ background: '#080c10' }}>
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-64 border-r"
        style={{ background: '#0e1420', borderColor: '#1e2a38' }}>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #00e5c3, #2d9cdb)' }}>
              <span className="text-xs font-bold text-black">QR</span>
            </div>
            <div>
              <div className="text-sm font-display font-bold">DEAO QR</div>
              <div className="text-xs font-mono" style={{ color: '#5a6a7e' }}>Admin</div>
            </div>
          </div>

          <nav className="space-y-1">
            {[
              { id: 'qrcodes', icon: '⬛', label: 'QR Codes' },
              { id: 'reports', icon: '🚩', label: 'Reports' },
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-all"
                style={activeTab === item.id
                  ? { background: 'rgba(0,229,195,0.08)', color: '#00e5c3', border: '1px solid rgba(0,229,195,0.15)' }
                  : { color: '#5a6a7e', border: '1px solid transparent' }}>
                <span>{item.icon}</span>
                {item.label}
                {item.id === 'reports' && reports.filter(r => r.status === 'PENDING').length > 0 && (
                  <span className="ml-auto text-xs px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
                    {reports.filter(r => r.status === 'PENDING').length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 border-t" style={{ borderColor: '#1e2a38' }}>
          <div className="flex items-center justify-between">
            <Link href="/" className="text-xs font-mono transition-colors" style={{ color: '#5a6a7e' }}>
              View Site →
            </Link>
            <button onClick={logout} className="text-xs font-mono transition-colors" style={{ color: '#5a6a7e' }}>
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="ml-64 p-8">
        {/* Metrics */}
        {metrics && (
          <div className="grid grid-cols-5 gap-4 mb-8">
            {[
              { label: 'Total QRs', value: metrics.total, color: '#e8edf4' },
              { label: 'Active', value: metrics.active, color: '#00e5c3' },
              { label: 'Expired', value: metrics.expired, color: '#fbbf24' },
              { label: 'Blocked', value: metrics.blocked, color: '#f87171' },
              { label: 'Total Clicks', value: metrics.totalClicks.toLocaleString(), color: '#2d9cdb' },
            ].map(m => (
              <div key={m.label} className="p-4 rounded-xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
                <div className="text-2xl font-display font-bold" style={{ color: m.color, fontWeight: 800 }}>{m.value}</div>
                <div className="text-xs font-mono mt-1" style={{ color: '#5a6a7e' }}>{m.label}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'qrcodes' && (
          <>
            {/* Filters */}
            <div className="flex items-center gap-3 mb-6">
              <input
                type="text"
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search by URL, slug, or email..."
                className="input-field flex-1 px-4 py-2.5 rounded-xl text-sm font-mono"
              />
              <div className="flex gap-2">
                {['all', 'active', 'expired', 'blocked'].map(f => (
                  <button key={f} onClick={() => { setFilter(f); setPage(1) }}
                    className="px-3 py-2.5 rounded-lg text-xs font-mono capitalize transition-all"
                    style={filter === f
                      ? { background: 'rgba(0,229,195,0.1)', border: '1px solid rgba(0,229,195,0.3)', color: '#00e5c3' }
                      : { background: '#0e1420', border: '1px solid #1e2a38', color: '#5a6a7e' }}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Table */}
            <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #1e2a38' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: '#0e1420' }}>
                    {['URL', 'Type / Slug', 'Clicks', 'Reports', 'Status', 'Actions'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-mono font-medium"
                        style={{ color: '#5a6a7e', borderBottom: '1px solid #1e2a38' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-sm" style={{ color: '#5a6a7e' }}>Loading...</td></tr>
                  ) : qrcodes.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-sm" style={{ color: '#5a6a7e' }}>No QR codes found</td></tr>
                  ) : qrcodes.map((qr, i) => (
                    <tr key={qr.id} style={{ background: i % 2 === 0 ? '#080c10' : '#0a0f16', borderBottom: '1px solid #1e2a38' }}>
                      <td className="px-4 py-3 max-w-xs">
                        <a href={qr.originalUrl} target="_blank" rel="noopener noreferrer"
                          className="font-mono text-xs truncate block hover:underline"
                          style={{ color: '#2d9cdb', maxWidth: '200px' }}>
                          {qr.originalUrl}
                        </a>
                        <span className="text-xs" style={{ color: '#5a6a7e' }}>
                          {new Date(qr.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-mono px-2 py-0.5 rounded"
                          style={{ background: '#131a24', color: '#8fa0b5' }}>
                          {qr.type}
                        </span>
                        {qr.slug && (
                          <div className="text-xs font-mono mt-1" style={{ color: '#5a6a7e' }}>/r/{qr.slug}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-sm" style={{ color: '#00e5c3' }}>{qr.clickCount}</td>
                      <td className="px-4 py-3 font-mono text-sm" style={{ color: qr.reportCount > 0 ? '#f87171' : '#5a6a7e' }}>
                        {qr.reportCount}
                      </td>
                      <td className="px-4 py-3">
                        {qr.isBlocked ? (
                          <span className="text-xs px-2 py-1 rounded font-mono"
                            style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171' }}>BLOCKED</span>
                        ) : qr.isExpired ? (
                          <span className="text-xs px-2 py-1 rounded font-mono"
                            style={{ background: 'rgba(234,179,8,0.1)', color: '#fbbf24' }}>EXPIRED</span>
                        ) : (
                          <span className="text-xs px-2 py-1 rounded font-mono"
                            style={{ background: 'rgba(0,229,195,0.1)', color: '#00e5c3' }}>ACTIVE</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          {qr.isBlocked ? (
                            <button onClick={() => action(qr.id, 'unblock')}
                              className="text-xs px-2 py-1 rounded font-mono transition-colors"
                              style={{ background: '#1e2a38', color: '#8fa0b5' }}>
                              Unblock
                            </button>
                          ) : (
                            <button onClick={() => action(qr.id, 'block')}
                              className="text-xs px-2 py-1 rounded font-mono transition-colors"
                              style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
                              Block
                            </button>
                          )}
                          <button onClick={() => { if (confirm('Delete this QR code?')) action(qr.id, 'delete') }}
                            className="text-xs px-2 py-1 rounded font-mono"
                            style={{ background: '#1e2a38', color: '#5a6a7e' }}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg text-sm font-mono disabled:opacity-30 transition-colors"
                  style={{ background: '#0e1420', border: '1px solid #1e2a38', color: '#8fa0b5' }}>
                  ←
                </button>
                <span className="text-sm font-mono" style={{ color: '#5a6a7e' }}>
                  Page {page} of {totalPages}
                </span>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg text-sm font-mono disabled:opacity-30 transition-colors"
                  style={{ background: '#0e1420', border: '1px solid #1e2a38', color: '#8fa0b5' }}>
                  →
                </button>
              </div>
            )}
          </>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-4">
            <h2 className="text-xl font-display font-bold mb-6" style={{ fontWeight: 700 }}>Abuse Reports</h2>
            {reports.length === 0 ? (
              <div className="p-8 text-center rounded-xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
                <p style={{ color: '#5a6a7e' }}>No reports yet. 🎉</p>
              </div>
            ) : reports.map(report => (
              <div key={report.id} className="p-5 rounded-xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`text-xs px-2 py-0.5 rounded font-mono`}
                        style={report.status === 'PENDING'
                          ? { background: 'rgba(234,179,8,0.1)', color: '#fbbf24', border: '1px solid rgba(234,179,8,0.2)' }
                          : report.status === 'BLOCKED'
                          ? { background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }
                          : { background: 'rgba(0,229,195,0.1)', color: '#00e5c3', border: '1px solid rgba(0,229,195,0.2)' }}>
                        {report.status}
                      </span>
                      <span className="text-xs font-mono" style={{ color: '#5a6a7e' }}>
                        {new Date(report.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm mb-2" style={{ color: '#e8edf4' }}>{report.reason}</p>
                    <p className="text-xs font-mono truncate" style={{ color: '#5a6a7e' }}>
                      QR → {report.qr.originalUrl}
                    </p>
                    {report.email && (
                      <p className="text-xs font-mono mt-1" style={{ color: '#5a6a7e' }}>
                        Reporter: {report.email}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    {report.status === 'PENDING' && (
                      <>
                        <button onClick={() => updateReport(report.id, 'REVIEWED')}
                          className="text-xs px-3 py-1.5 rounded-lg font-mono transition-colors"
                          style={{ background: 'rgba(0,229,195,0.1)', color: '#00e5c3', border: '1px solid rgba(0,229,195,0.2)' }}>
                          Mark Reviewed
                        </button>
                        <button onClick={() => action(report.qrId, 'block').then(() => updateReport(report.id, 'BLOCKED'))}
                          className="text-xs px-3 py-1.5 rounded-lg font-mono transition-colors"
                          style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
                          Block QR
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

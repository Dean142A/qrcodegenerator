'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminLoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      router.push('/admin/dashboard')
    } catch (err: any) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid-bg flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5"
            style={{ background: 'linear-gradient(135deg, #00e5c3, #2d9cdb)' }}>
            <span className="text-xl font-bold text-black">A</span>
          </div>
          <h1 className="text-2xl font-display font-bold" style={{ fontWeight: 800 }}>Admin Access</h1>
          <p className="text-sm mt-1" style={{ color: '#5a6a7e' }}>Deao QR Control Panel</p>
        </div>

        <div className="p-8 rounded-2xl" style={{ background: '#0e1420', border: '1px solid #1e2a38' }}>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="admin"
                className="input-field w-full px-4 py-3 rounded-xl text-sm font-mono"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium" style={{ color: '#8fa0b5' }}>Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field w-full px-4 py-3 rounded-xl text-sm font-mono"
              />
            </div>

            {error && (
              <div className="px-4 py-3 rounded-xl text-sm font-mono"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="btn-primary w-full py-3.5 rounded-xl text-sm disabled:opacity-50">
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

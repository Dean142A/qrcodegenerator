// lib/geoip.ts
// Uses ip-api.com (free, no key needed, 45 req/min for HTTP)
// For production at scale, consider ipinfo.io or MaxMind GeoLite2 local DB

const cache = new Map<string, { country: string; ts: number }>()
const CACHE_TTL = 1000 * 60 * 60 // 1 hour

export async function lookupCountry(ip: string): Promise<string | null> {
  // Skip private/local IPs
  if (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    ip.startsWith('172.')
  ) {
    return null
  }

  // Check cache
  const cached = cache.get(ip)
  if (cached && Date.now() - cached.ts < CACHE_TTL) {
    return cached.country
  }

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 2000) // 2s timeout

    const res = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`, {
      signal: controller.signal,
    })
    clearTimeout(timeout)

    if (!res.ok) return null

    const data = await res.json()
    const country = data.countryCode || null

    if (country) {
      cache.set(ip, { country, ts: Date.now() })
    }

    return country
  } catch {
    // Fail silently — analytics are best-effort, never block redirects
    return null
  }
}

// lib/rateLimit.ts
import redis from './redis'

export async function checkRateLimit(ip: string, max = 5, windowSeconds = 60): Promise<{ allowed: boolean; remaining: number }> {
  const key = `rate:${ip}`
  const current = await redis.incr(key)
  
  if (current === 1) {
    await redis.expire(key, windowSeconds)
  }

  return {
    allowed: current <= max,
    remaining: Math.max(0, max - current),
  }
}

import "server-only"

/**
 * Daily AI allowance per visitor (IP and cookie both count).
 * Uses Upstash Redis over REST when UPSTASH_REDIS_REST_URL/TOKEN are set, so the
 * limit holds across serverless instances; otherwise an in-memory map.
 */
export const DAILY_AI_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 20)

const memory = new Map<string, { n: number; reset: number }>()

const dayKey = () => new Date().toISOString().slice(0, 10)

async function upstash(cmd: string[]) {
  const res = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`Upstash ${res.status}`)
  return (await res.json()) as { result: number }
}

async function incr(key: string): Promise<number> {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    try {
      const { result } = await upstash(["INCR", key])
      if (result === 1) await upstash(["EXPIRE", key, "90000"])
      return result
    } catch {
      /* fall through to memory */
    }
  }
  const now = Date.now()
  const e = memory.get(key)
  if (!e || e.reset < now) {
    memory.set(key, { n: 1, reset: now + 86_400_000 })
    return 1
  }
  e.n++
  return e.n
}

/** Counts one AI request for this visitor. Returns whether it is allowed and how many are left. */
export async function takeAiAllowance(ip: string, visitorId: string) {
  const d = dayKey()
  const [a, b] = await Promise.all([incr(`baton:ai:${d}:ip:${ip}`), incr(`baton:ai:${d}:v:${visitorId}`)])
  const used = Math.max(a, b)
  return { allowed: used <= DAILY_AI_LIMIT, remaining: Math.max(0, DAILY_AI_LIMIT - used) }
}

export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local"
}

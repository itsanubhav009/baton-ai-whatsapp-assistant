import "server-only"
import type { ChatTurn, ScriptState } from "@/lib/assistant/types"

/**
 * Conversation memory for real WhatsApp numbers. Upstash Redis when configured
 * (survives cold starts), otherwise in-memory with a 24-hour TTL.
 */
interface Thread {
  turns: ChatTurn[]
  state: ScriptState
  humanMode: boolean
}

const memory = new Map<string, { t: Thread; exp: number }>()
const KEY = (waId: string) => `baton:thread:${waId}`
const empty = (): Thread => ({ turns: [], state: {}, humanMode: false })

async function redis(cmd: (string | number)[]) {
  const res = await fetch(process.env.UPSTASH_REDIS_REST_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`Upstash ${res.status}`)
  return (await res.json()) as { result: string | null }
}
const redisOn = () => Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)

export async function loadThread(waId: string): Promise<Thread> {
  if (redisOn()) {
    try {
      const { result } = await redis(["GET", KEY(waId)])
      return result ? (JSON.parse(result) as Thread) : empty()
    } catch {
      /* fall back to memory */
    }
  }
  const e = memory.get(waId)
  return e && e.exp > Date.now() ? e.t : empty()
}

export async function saveThread(waId: string, t: Thread) {
  const trimmed: Thread = { ...t, turns: t.turns.slice(-30) }
  if (redisOn()) {
    try {
      await redis(["SET", KEY(waId), JSON.stringify(trimmed), "EX", 86_400])
      return
    } catch {
      /* fall back to memory */
    }
  }
  memory.set(waId, { t: trimmed, exp: Date.now() + 86_400_000 })
}

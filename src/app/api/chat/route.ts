import { cookies } from "next/headers"
import { parseChat } from "@/lib/server/sanitize"
import { clientIp, takeAiAllowance, DAILY_AI_LIMIT } from "@/lib/server/rate-limit"
import { aiEnabled } from "@/lib/assistant/ai"
import { respond } from "@/lib/assistant/respond"

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 })
  }
  const parsed = parseChat(body)
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 422 })

  const jar = await cookies()
  let visitor = jar.get("baton_vid")?.value
  if (!visitor || !/^[a-f0-9-]{36}$/.test(visitor)) {
    visitor = crypto.randomUUID()
    jar.set("baton_vid", visitor, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 365, path: "/" })
  }

  let allowAi = aiEnabled()
  let remaining: number | undefined
  let notice: string | undefined
  if (allowAi) {
    const a = await takeAiAllowance(clientIp(req), visitor)
    allowAi = a.allowed
    remaining = a.remaining
    if (!a.allowed) notice = `You've used today's ${DAILY_AI_LIMIT} live AI replies, so Baton is answering from its scripted demo until tomorrow.`
  }

  const res = await respond({
    turns: parsed.data.messages,
    knowledge: parsed.data.knowledge,
    bookings: parsed.data.bookings,
    state: parsed.data.state,
    conversationId: parsed.data.conversationId,
    allowAi,
  })
  return Response.json({ ...res, remaining, notice: res.notice ?? notice })
}

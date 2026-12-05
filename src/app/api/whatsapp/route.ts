import { after } from "next/server"
import { defaultKnowledge } from "@/lib/salon/data"
import { respond } from "@/lib/assistant/respond"
import { inboundTexts, markRead, sendText, validSignature, whatsappConfigured } from "@/lib/server/whatsapp"
import { loadThread, saveThread } from "@/lib/server/conversations"
import { takeAiAllowance } from "@/lib/server/rate-limit"

/**
 * WhatsApp Cloud API webhook.
 * GET  - Meta's verification handshake (hub.mode / hub.verify_token / hub.challenge)
 * POST - inbound messages: verify signature, ack fast, reply in the background.
 * With no WHATSAPP_* env vars it answers in demo mode and sends nothing.
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const mode = url.searchParams.get("hub.mode")
  const token = url.searchParams.get("hub.verify_token")
  const challenge = url.searchParams.get("hub.challenge")
  if (!whatsappConfigured()) return Response.json({ mode: "demo", detail: "Set WHATSAPP_* env vars to connect a number." }, { status: 503 })
  if (mode === "subscribe" && token && token === process.env.WHATSAPP_VERIFY_TOKEN && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } })
  }
  return new Response("Forbidden", { status: 403 })
}

export async function POST(req: Request) {
  const raw = await req.text()
  if (!whatsappConfigured()) return Response.json({ mode: "demo", received: true })
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) return new Response("Invalid signature", { status: 401 })

  let payload: unknown
  try {
    payload = JSON.parse(raw)
  } catch {
    return new Response("Bad JSON", { status: 400 })
  }
  const texts = inboundTexts(payload)

  // Meta expects a quick 200; the reply is generated after the response is sent.
  after(async () => {
    for (const m of texts) {
      try {
        await markRead(m.id)
        const thread = await loadThread(m.from)
        thread.turns.push({ role: "user", text: m.text })
        if (thread.humanMode) {
          await saveThread(m.from, thread)
          continue
        }
        const allowance = await takeAiAllowance(`wa:${m.from}`, `wa:${m.from}`)
        const res = await respond({
          turns: thread.turns,
          knowledge: defaultKnowledge,
          bookings: [],
          state: thread.state,
          conversationId: m.from,
          allowAi: allowance.allowed,
        })
        await sendText(m.from, res.reply, m.id)
        thread.turns.push({ role: "assistant", text: res.reply })
        thread.state = res.state ?? {}
        if (res.handoff) thread.humanMode = true
        await saveThread(m.from, thread)
      } catch (e) {
        console.error("[baton] whatsapp reply failed", e instanceof Error ? e.message : e)
      }
    }
  })
  return Response.json({ received: texts.length })
}

import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

/** WhatsApp Cloud API (Meta Graph API). All calls are server-side only. */
export const whatsappConfigured = () =>
  Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_VERIFY_TOKEN && process.env.WHATSAPP_APP_SECRET)

const graph = () => `https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION || "v23.0"}`

/** Checks Meta's X-Hub-Signature-256 header against the raw body. */
export function validSignature(raw: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET
  if (!secret || !header?.startsWith("sha256=")) return false
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"))
  const given = Buffer.from(header.slice(7))
  return expected.length === given.length && timingSafeEqual(expected, given)
}

export async function sendText(to: string, body: string, replyTo?: string) {
  const res = await fetch(`${graph()}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "text",
      text: { preview_url: false, body: body.slice(0, 4096) },
      ...(replyTo ? { context: { message_id: replyTo } } : {}),
    }),
  })
  if (!res.ok) throw new Error(`WhatsApp send failed: ${res.status}`)
}

export async function markRead(messageId: string) {
  await fetch(`${graph()}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: messageId }),
  }).catch(() => {})
}

export interface InboundText {
  from: string
  id: string
  text: string
  name?: string
}

/** Pulls text messages out of a webhook payload. Other message types are ignored. */
export function inboundTexts(payload: unknown): InboundText[] {
  const out: InboundText[] = []
  const p = payload as {
    entry?: { changes?: { value?: { contacts?: { wa_id: string; profile?: { name?: string } }[]; messages?: { from: string; id: string; type: string; text?: { body: string } }[] } }[] }[]
  }
  for (const entry of p.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value
      for (const m of v?.messages ?? []) {
        if (m.type === "text" && m.text?.body) {
          out.push({ from: m.from, id: m.id, text: m.text.body, name: v?.contacts?.find((c) => c.wa_id === m.from)?.profile?.name })
        }
      }
    }
  }
  return out
}

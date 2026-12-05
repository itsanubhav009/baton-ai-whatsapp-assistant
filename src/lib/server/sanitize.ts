import "server-only"
import { z } from "zod"
import { defaultKnowledge } from "@/lib/salon/data"
import type { Knowledge, SalonBooking } from "@/lib/salon/types"
import type { ChatRequest, ScriptState } from "@/lib/assistant/types"

/**
 * The demo keeps the knowledge base and bookings in the visitor's browser and
 * sends them with each message. Everything is size-limited and validated here.
 */
const service = z.object({
  id: z.string().regex(/^svc-[a-z0-9-]{1,40}$/),
  name: z.string().min(1).max(60),
  category: z.enum(["Cuts", "Colour", "Styling", "Treatments"]),
  durationMin: z.number().int().min(10).max(480),
  pricePence: z.number().int().min(0).max(500_000),
  priceFrom: z.boolean(),
  stylistIds: z.array(z.string().max(20)).min(1).max(6),
  note: z.string().max(200).optional(),
})
const faq = z.object({ id: z.string().regex(/^faq-[a-z0-9-]{1,40}$/), q: z.string().min(1).max(160), a: z.string().min(1).max(500) })
const day = z.object({ open: z.boolean(), start: z.string().regex(/^\d{2}:\d{2}$/), end: z.string().regex(/^\d{2}:\d{2}$/) })
const knowledge = z.object({
  businessName: z.string().min(1).max(60),
  area: z.string().min(1).max(80),
  phoneDisplay: z.string().max(30),
  services: z.array(service).min(1).max(40),
  stylists: z.array(z.object({ id: z.string().max(20), name: z.string().max(40), initials: z.string().max(3), role: z.string().max(40), days: z.array(z.number().int().min(0).max(6)).max(7) })).min(1).max(12),
  faq: z.array(faq).max(30),
  hours: z.object({ 0: day, 1: day, 2: day, 3: day, 4: day, 5: day, 6: day }),
  tone: z.enum(["warm", "professional", "playful"]),
  emoji: z.boolean(),
  signOff: z.string().max(60),
  languages: z.array(z.string().max(20)).min(1).max(8),
  handoffName: z.string().min(1).max(30),
})
const booking = z.object({
  id: z.string().max(60),
  ref: z.string().max(12),
  serviceId: z.string().max(50),
  stylistId: z.string().max(20),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  customerName: z.string().max(60),
  phone: z.string().max(30),
  source: z.enum(["whatsapp", "website", "phone"]),
  createdBy: z.enum(["ai", "human"]),
  status: z.enum(["confirmed", "cancelled", "completed"]),
  conversationId: z.string().max(60).optional(),
  createdAt: z.string().max(40),
})
const slot = z.object({ date: z.string(), start: z.string(), end: z.string(), stylistId: z.string() })
const state = z.object({
  pendingServiceId: z.string().max(50).optional(),
  offered: z.array(slot).max(4).optional(),
  chosen: slot.optional(),
  customerName: z.string().max(60).optional(),
  unknownCount: z.number().int().min(0).max(10).optional(),
})
export const chatSchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().min(1).max(1200) })).min(1).max(40),
  knowledge: knowledge.optional(),
  bookings: z.array(booking).max(400).optional(),
  state: state.optional(),
  conversationId: z.string().max(60).optional(),
})

export function parseChat(body: unknown): { ok: true; data: Required<Pick<ChatRequest, "messages">> & { knowledge: Knowledge; bookings: SalonBooking[]; state: ScriptState; conversationId?: string } } | { ok: false; error: string } {
  const r = chatSchema.safeParse(body)
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Invalid request" }
  const k = r.data.knowledge ?? defaultKnowledge
  // Every service must point at a known stylist.
  const ids = new Set(k.stylists.map((s) => s.id))
  const knowledgeOk = k.services.every((s) => s.stylistIds.every((id) => ids.has(id)))
  return {
    ok: true,
    data: {
      messages: r.data.messages,
      knowledge: (knowledgeOk ? k : defaultKnowledge) as Knowledge,
      bookings: (r.data.bookings ?? []) as SalonBooking[],
      state: r.data.state ?? {},
      conversationId: r.data.conversationId,
    },
  }
}

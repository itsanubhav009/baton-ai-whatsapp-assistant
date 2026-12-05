import { z } from "zod"
import type { Knowledge, SalonBooking, SlotOffer } from "@/lib/salon/types"
import { findSlots, isFree } from "@/lib/salon/slots"
import { formatPrice } from "@/lib/salon/data"
import { addDays, dayLong, relativeDay, time12, weekday } from "@/lib/salon/time"
import type { Handoff, Source } from "./types"

/** Mutable context for one assistant turn. Both the AI and scripted engines use it. */
export interface ToolContext {
  knowledge: Knowledge
  bookings: SalonBooking[]
  now: { date: string; minutes: number }
  sources: Source[]
  offered: SlotOffer[]
  booking?: SalonBooking
  handoff?: Handoff
  conversationId?: string
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]

/** "today" | "tomorrow" | weekday name | YYYY-MM-DD -> search constraints */
export function parseDay(input: string | undefined, today: string): { fromDate?: string; dayOfWeek?: number } {
  if (!input) return {}
  const v = input.trim().toLowerCase()
  if (v === "today") return { fromDate: today, dayOfWeek: weekday(today) }
  if (v === "tomorrow") {
    const t = addDays(today, 1)
    return { fromDate: t, dayOfWeek: weekday(t) }
  }
  const idx = DAYS.findIndex((d) => v.startsWith(d.slice(0, 3)))
  if (idx >= 0) return { dayOfWeek: idx }
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return { fromDate: v, dayOfWeek: weekday(v) }
  return {}
}

export const slotLabel = (s: SlotOffer, k: Knowledge, today: string) => {
  const who = k.stylists.find((x) => x.id === s.stylistId)?.name ?? "the team"
  const rel = relativeDay(s.date, today)
  return `${rel.charAt(0).toUpperCase()}${rel.slice(1)} ${time12(s.start)} with ${who}`
}

export function makeRef() {
  const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
  let s = "HV-"
  for (let i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]
  return s
}

export const toolSchemas = {
  get_prices: z.object({ query: z.string().max(80).optional() }),
  check_slots: z.object({
    service_id: z.string(),
    preferred_day: z.string().max(20).optional(),
    part_of_day: z.enum(["morning", "afternoon", "evening", "any"]).optional(),
    stylist_id: z.string().optional(),
  }),
  create_booking: z.object({
    service_id: z.string(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    start: z.string().regex(/^\d{2}:\d{2}$/),
    stylist_id: z.string(),
    customer_name: z.string().min(1).max(60),
  }),
  handoff: z.object({
    reason: z.enum(["complaint", "medical_or_allergy", "refund_or_payment", "unsure", "customer_request", "other"]),
    summary: z.string().min(1).max(300),
  }),
}

export type ToolName = keyof typeof toolSchemas

export const toolDefinitions = (k: Knowledge) => [
  {
    name: "get_prices",
    description:
      "Look up services, prices and durations from the salon's price list. Use before quoting any price. Returns items with ids you must cite as [[id]].",
    input_schema: {
      type: "object" as const,
      properties: { query: { type: "string", description: "Optional words to filter by, e.g. 'balayage' or 'cut'. Omit for the full list." } },
      additionalProperties: false,
    },
  },
  {
    name: "check_slots",
    description:
      "Find real free appointment times for a service. Returns up to 4 options. Offer at most 3 to the customer and never invent times.",
    input_schema: {
      type: "object" as const,
      properties: {
        service_id: { type: "string", enum: k.services.map((s) => s.id) },
        preferred_day: { type: "string", description: "'today', 'tomorrow', a weekday name, or YYYY-MM-DD. Omit for the soonest." },
        part_of_day: { type: "string", enum: ["morning", "afternoon", "evening", "any"] },
        stylist_id: { type: "string", enum: k.stylists.map((s) => s.id) },
      },
      required: ["service_id"],
      additionalProperties: false,
    },
  },
  {
    name: "create_booking",
    description:
      "Book an appointment. Only call after the customer has picked one of the times check_slots returned and given their first name. Never say a booking is confirmed unless this succeeds.",
    input_schema: {
      type: "object" as const,
      properties: {
        service_id: { type: "string", enum: k.services.map((s) => s.id) },
        date: { type: "string", description: "YYYY-MM-DD from check_slots" },
        start: { type: "string", description: "HH:mm from check_slots" },
        stylist_id: { type: "string", enum: k.stylists.map((s) => s.id) },
        customer_name: { type: "string" },
      },
      required: ["service_id", "date", "start", "stylist_id", "customer_name"],
      additionalProperties: false,
    },
  },
  {
    name: "handoff",
    description:
      "Pass the conversation to a person on the team. Use for complaints, refunds or payment disputes, allergic reactions or anything medical, when the customer asks for a person, or when you are not sure of the answer.",
    input_schema: {
      type: "object" as const,
      properties: {
        reason: { type: "string", enum: ["complaint", "medical_or_allergy", "refund_or_payment", "unsure", "customer_request", "other"] },
        summary: { type: "string", description: "One or two sentences for the team: what the customer wants." },
      },
      required: ["reason", "summary"],
      additionalProperties: false,
    },
  },
]

/** Runs one tool call. Returns the JSON string handed back to the model. */
export function runTool(name: string, rawInput: unknown, ctx: ToolContext): { ok: boolean; content: string } {
  const schema = toolSchemas[name as ToolName]
  if (!schema) return { ok: false, content: JSON.stringify({ error: `Unknown tool ${name}` }) }
  const parsed = schema.safeParse(rawInput)
  if (!parsed.success) return { ok: false, content: JSON.stringify({ error: "Invalid input", issues: parsed.error.issues.map((i) => i.message) }) }
  const k = ctx.knowledge

  if (name === "get_prices") {
    const q = (parsed.data as z.infer<typeof toolSchemas.get_prices>).query?.toLowerCase().trim()
    const words = q ? q.split(/\s+/).filter((w) => w.length > 2) : []
    const items = k.services.filter((s) => !words.length || words.some((w) => `${s.name} ${s.category}`.toLowerCase().includes(w)))
    const list = (items.length ? items : k.services).map((s) => ({
      id: s.id,
      name: s.name,
      price: formatPrice(s.pricePence, s.priceFrom),
      duration_min: s.durationMin,
      note: s.note ?? null,
    }))
    return { ok: true, content: JSON.stringify({ services: list, cite_as: "[[id]]" }) }
  }

  if (name === "check_slots") {
    const d = parsed.data as z.infer<typeof toolSchemas.check_slots>
    const svc = k.services.find((s) => s.id === d.service_id)
    if (!svc) return { ok: false, content: JSON.stringify({ error: "Unknown service_id" }) }
    const day = parseDay(d.preferred_day, ctx.now.date)
    let slots = findSlots(k, ctx.bookings, { serviceId: svc.id, ...day, partOfDay: d.part_of_day, stylistId: d.stylist_id }, ctx.now)
    let note: string | null = null
    if (!slots.length && (day.dayOfWeek !== undefined || d.part_of_day)) {
      slots = findSlots(k, ctx.bookings, { serviceId: svc.id, stylistId: d.stylist_id }, ctx.now)
      note = "Nothing free at the requested time; these are the soonest alternatives."
    }
    ctx.offered = slots
    if (!ctx.sources.some((s) => s.id === "slots")) ctx.sources.push({ id: "slots", kind: "slots", label: "Live availability" })
    return {
      ok: true,
      content: JSON.stringify({
        service: svc.name,
        note,
        slots: slots.map((s) => ({ date: s.date, start: s.start, stylist_id: s.stylistId, label: slotLabel(s, k, ctx.now.date) })),
      }),
    }
  }

  if (name === "create_booking") {
    const d = parsed.data as z.infer<typeof toolSchemas.create_booking>
    const svc = k.services.find((s) => s.id === d.service_id)
    if (!svc) return { ok: false, content: JSON.stringify({ error: "Unknown service_id" }) }
    if (!isFree(k, ctx.bookings, svc.id, d.stylist_id, d.date, d.start, ctx.now)) {
      return { ok: false, content: JSON.stringify({ error: "That time is no longer free. Call check_slots again and offer new times." }) }
    }
    const [h, m] = d.start.split(":").map(Number)
    const endMin = h * 60 + m + svc.durationMin
    const booking: SalonBooking = {
      id: crypto.randomUUID(),
      ref: makeRef(),
      serviceId: svc.id,
      stylistId: d.stylist_id,
      date: d.date,
      start: d.start,
      end: `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`,
      customerName: d.customer_name.trim().split(/\s+/)[0].replace(/^./, (c) => c.toUpperCase()),
      phone: "",
      source: "whatsapp",
      createdBy: "ai",
      status: "confirmed",
      conversationId: ctx.conversationId,
      createdAt: new Date().toISOString(),
    }
    ctx.bookings = [...ctx.bookings, booking]
    ctx.booking = booking
    ctx.sources.push({ id: `booking-${booking.ref}`, kind: "booking", label: `Booked · ${booking.ref}` })
    return {
      ok: true,
      content: JSON.stringify({
        booked: true,
        ref: booking.ref,
        when: `${dayLong(booking.date)} at ${time12(booking.start)}`,
        stylist: k.stylists.find((s) => s.id === booking.stylistId)?.name,
        service: svc.name,
        price: formatPrice(svc.pricePence, svc.priceFrom),
        patch_test_needed: svc.category === "Colour" && svc.id !== "svc-gloss",
      }),
    }
  }

  const d = parsed.data as z.infer<typeof toolSchemas.handoff>
  ctx.handoff = { reason: d.reason, summary: d.summary }
  ctx.sources.push({ id: "handoff", kind: "handoff", label: `Handed to ${k.handoffName}` })
  return { ok: true, content: JSON.stringify({ handed_off: true, team_member: k.handoffName, tell_customer: `${k.handoffName} from the team will reply here shortly.` }) }
}

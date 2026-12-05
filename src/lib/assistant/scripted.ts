import type { Knowledge, SlotOffer } from "@/lib/salon/types"
import { formatPrice } from "@/lib/salon/data"
import { dayLong, time12, toMin } from "@/lib/salon/time"
import type { ChatResponse, ChatTurn, HandoffReason, ScriptState } from "./types"
import { runTool, slotLabel, type ToolContext } from "./tools"
import { extractCitations, mergeSources } from "./citations"

/**
 * Deterministic assistant used when there's no API key, when the daily AI limit
 * is reached, or when the AI call fails. It answers from the same knowledge base,
 * runs the same tools and produces the same source chips, so the demo always works.
 */

const SERVICE_ALIASES: [RegExp, string][] = [
  [/balayage|highlight|ombr/i, "svc-balayage"],
  [/root/i, "svc-root-touch"],
  [/gloss|toner|tone/i, "svc-gloss"],
  [/colou?r|dye|tint/i, "svc-full-colour"],
  [/bridal|wedding|bride/i, "svc-bridal-trial"],
  [/olaplex|bond|treatment|repair/i, "svc-bond-treatment"],
  [/blow ?-?dry|blowout|blow out/i, "svc-blow-dry"],
  [/\b(kid|kids|child|children|son|daughter|boy|girl)\b/i, "svc-kids-cut"],
  [/\b(men'?s|gents?|man|guy|fade|beard|barber)\b/i, "svc-mens-cut"],
  [/\b(cut|trim|haircut|hair cut|chop)\b/i, "svc-cut-finish"],
]

const FAQ_INTENTS: [RegExp, string][] = [
  [/patch ?test|allergy test/i, "faq-patch-test"],
  [/deposit/i, "faq-deposit"],
  [/cancel|reschedul|move my|change my (appointment|booking)/i, "faq-cancellation"],
  [/\blate\b|running behind/i, "faq-late"],
  [/park|car\b|tube|station|get there|directions/i, "faq-parking"],
  [/\bpay\b|payment|card|cash|apple pay/i, "faq-payment"],
  [/gift ?card|voucher|present/i, "faq-gift-cards"],
  [/wheelchair|accessib|step-free|disab/i, "faq-accessibility"],
  [/product|vegan|cruelty|brand/i, "faq-products"],
]

const HANDOFF_INTENTS: [RegExp, HandoffReason][] = [
  [/allerg|reaction|rash|burn|itch|swell|sore scalp|bleed/i, "medical_or_allergy"],
  [/refund|money back|charged twice|overcharg|dispute/i, "refund_or_payment"],
  [/complain|unhappy|disappointed|terrible|awful|ruined|not happy|rude/i, "complaint"],
  [/speak to (a |an )?(person|human|someone|manager|staff)|real person|human please|talk to (someone|a person)|call me/i, "customer_request"],
]

const detectService = (t: string) => SERVICE_ALIASES.find(([re]) => re.test(t))?.[1]

function pickSlot(text: string, offered: SlotOffer[]): SlotOffer | undefined {
  const t = text.toLowerCase()
  const n = t.match(/(?:^|\b)(?:option\s*)?([1-4])(?:st|nd|rd|th)?\b/)
  if (n && offered[Number(n[1]) - 1]) return offered[Number(n[1]) - 1]
  if (/first/.test(t)) return offered[0]
  if (/second/.test(t)) return offered[1]
  if (/third|last/.test(t)) return offered[Math.min(2, offered.length - 1)]
  const tm = t.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/)
  if (tm) {
    let h = Number(tm[1])
    const m = Number(tm[2] ?? 0)
    if (tm[3] === "pm" && h < 12) h += 12
    if (!tm[3] && h < 8) h += 12
    const found = offered.find((o) => toMin(o.start) === h * 60 + m)
    if (found) return found
  }
  return undefined
}

const looksLikeName = (t: string) => /^[a-zà-ÿ'’-]{2,20}(\s[a-zà-ÿ'’-]{2,20})?[.!]?$/i.test(t.trim()) && !/^(yes|yeah|no|ok|okay|thanks|thank you|hi|hello|hey|great|perfect|sure)$/i.test(t.trim())

export function scriptedReply(turns: ChatTurn[], ctx: ToolContext, state: ScriptState = {}): ChatResponse {
  const k = ctx.knowledge
  const last = [...turns].reverse().find((t) => t.role === "user")?.text.trim() ?? ""
  const s: ScriptState = { ...state }
  const say = (text: string, extra: Partial<ChatResponse> = {}): ChatResponse => {
    const cited = extractCitations(text, k)
    return { reply: cited.text, sources: mergeSources(cited.sources, ctx.sources), booking: ctx.booking, handoff: ctx.handoff, mode: "scripted", state: s, ...extra }
  }

  // 1. Hand-offs come first: complaints, medical, refunds, asking for a person.
  const handoff = HANDOFF_INTENTS.find(([re]) => re.test(last))
  if (handoff) {
    runTool("handoff", { reason: handoff[1], summary: `Customer wrote: "${last.slice(0, 200)}"` }, ctx)
    const lead =
      handoff[1] === "medical_or_allergy"
        ? "I'm sorry you're dealing with that. I can't give medical advice, and if it's severe please call NHS 111 or 999."
        : handoff[1] === "complaint"
          ? "I'm really sorry to hear that."
          : "Of course."
    return say(`${lead} I've passed this to ${k.handoffName} on the team, who'll reply here shortly.`, { state: {} })
  }

  // 2. Waiting for a name to finish a booking.
  if (s.chosen && s.pendingServiceId && looksLikeName(last)) {
    const name = last.replace(/[.!]$/, "").split(/\s+/)[0]
    const r = runTool("create_booking", { service_id: s.pendingServiceId, date: s.chosen.date, start: s.chosen.start, stylist_id: s.chosen.stylistId, customer_name: name }, ctx)
    if (ctx.booking) {
      const svc = k.services.find((x) => x.id === s.pendingServiceId)!
      const patch = svc.category === "Colour" && svc.id !== "svc-gloss" ? `\nColour needs a free patch test 48 hours before; pop in any time we're open [[faq-patch-test]].` : ""
      const who = k.stylists.find((x) => x.id === ctx.booking!.stylistId)?.name
      return say(
        `You're booked, ${ctx.booking.customerName}. ${svc.name} with ${who}, ${dayLong(ctx.booking.date)} at ${time12(ctx.booking.start)}. Reference ${ctx.booking.ref}.${patch}\nSee you then!`,
        { state: {} },
      )
    }
    void r
    // Slot was taken in the meantime: offer fresh times.
    runTool("check_slots", { service_id: s.pendingServiceId }, ctx)
    s.offered = ctx.offered
    s.chosen = undefined
    return say(`Sorry, that time was just taken. Here's what's free now:\n${list(ctx.offered, k, ctx.now.date)}\nWhich works?`, { offered: ctx.offered })
  }

  // 3. Picking one of the offered times.
  if (s.offered?.length && s.pendingServiceId) {
    const chosen = pickSlot(last, s.offered)
    if (chosen) {
      s.chosen = chosen
      return say(`${slotLabel(chosen, k, ctx.now.date)} it is. What's your first name for the booking?`)
    }
  }

  const service = detectService(last)
  const wantsPrice = /how much|price|cost|£|\$|charge|expensive|cheap/i.test(last)
  const wantsBooking = /book|appointment|availab|free|slot|space|come in|squeeze|fit me|today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|morning|afternoon|evening|this week|next week/i.test(last)

  // 4. Booking.
  if (wantsBooking && (service || s.pendingServiceId)) {
    const serviceId = service ?? s.pendingServiceId!
    const dayMatch = last.match(/today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i)?.[0]
    const part = /morning/i.test(last) ? "morning" : /afternoon/i.test(last) ? "afternoon" : /evening|after work/i.test(last) ? "evening" : undefined
    runTool("check_slots", { service_id: serviceId, preferred_day: dayMatch, part_of_day: part }, ctx)
    const svc = k.services.find((x) => x.id === serviceId)!
    s.pendingServiceId = serviceId
    s.offered = ctx.offered.slice(0, 3)
    s.chosen = undefined
    if (!s.offered.length) return say(`I can't see a free ${svc.name.toLowerCase()} in the next two weeks. I've asked ${k.handoffName} to check the waiting list for you.`)
    const day = dayMatch ? `${dayMatch.charAt(0).toUpperCase()}${dayMatch.slice(1).toLowerCase()} ` : ""
    return say(
      `${svc.name} is ${formatPrice(svc.pricePence, svc.priceFrom)} and takes ${duration(svc.durationMin)} [[${svc.id}]]. Free ${day}times:\n${list(s.offered, k, ctx.now.date)}\nReply with a number to book.`,
      { offered: s.offered },
    )
  }

  // 5. Prices.
  if (wantsPrice || (service && !wantsBooking)) {
    if (service) {
      const svc = k.services.find((x) => x.id === service)!
      s.pendingServiceId = svc.id
      return say(`${svc.name} is ${formatPrice(svc.pricePence, svc.priceFrom)} and takes ${duration(svc.durationMin)} [[${svc.id}]].${svc.note ? ` ${svc.note.replace(/\.$/, "")} [[faq-patch-test]].` : ""}\nWant me to find you a time?`)
    }
    const top = ["svc-cut-finish", "svc-mens-cut", "svc-blow-dry", "svc-balayage"].map((id) => k.services.find((x) => x.id === id)!)
    return say(`Some of our most booked services:\n${top.map((x) => `• ${x.name}: ${formatPrice(x.pricePence, x.priceFrom)} [[${x.id}]]`).join("\n")}\nWhich one are you after?`)
  }

  // 6. Opening hours.
  if (/open|hours|close|closing|what time/i.test(last)) {
    const named = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"].findIndex((d) => new RegExp(d.slice(0, 3), "i").test(last))
    if (named >= 0) {
      const h = k.hours[named as 0]
      const dayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][named]
      return say(h.open ? `On ${dayName}s we're open ${time12(h.start)} to ${time12(h.end)} [[hours]].` : `We're closed on ${dayName}s [[hours]].`)
    }
    const order = [2, 3, 4, 5, 6, 0] as const
    const lines = order.map((d) => {
      const h = k.hours[d]
      return `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]} ${time12(h.start)}–${time12(h.end)}`
    })
    return say(`We're open ${lines.join(", ")}, and closed on Mondays [[hours]].`)
  }

  // 7. FAQs.
  const faq = FAQ_INTENTS.find(([re]) => re.test(last))
  if (faq) {
    const item = k.faq.find((f) => f.id === faq[1])!
    return say(`${item.a} [[${item.id}]]`)
  }

  // 8. Greeting / thanks.
  if (/^(hi|hello|hey|hiya|morning|good (morning|afternoon|evening))\b/i.test(last) || last.length < 4) {
    return say(`Hi! You're through to ${k.businessName} in ${k.area.split(",")[0]}. I can check prices, find you a time and book it, or answer questions about the salon. What can I help with?`)
  }
  if (/thank|cheers|ta\b|perfect|great/i.test(last)) return say(`You're welcome! Anything else, just message here.`)

  // 9. Not sure: offer options first, hand off on the second miss.
  s.unknownCount = (s.unknownCount ?? 0) + 1
  if (s.unknownCount >= 2) {
    runTool("handoff", { reason: "unsure", summary: `Assistant couldn't answer: "${last.slice(0, 200)}"` }, ctx)
    return say(`I don't want to guess on that one, so I've asked ${k.handoffName} on the team to reply here.`, { state: {} })
  }
  return say(`I'm not sure I've got that. I can help with prices, booking, opening hours, parking, patch tests and our cancellation policy. What would you like to know?`)
}

function list(slots: SlotOffer[], k: Knowledge, today: string) {
  return slots.map((o, i) => `${i + 1}. ${slotLabel(o, k, today)}`).join("\n")
}

function duration(m: number) {
  if (m < 60) return `about ${m} minutes`
  if (m % 60 === 0) return `about ${m / 60} hour${m > 60 ? "s" : ""}`
  return `about ${Math.floor(m / 60)} hr ${m % 60} min`
}

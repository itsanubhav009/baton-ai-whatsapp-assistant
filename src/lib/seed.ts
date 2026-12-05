import type { Conversation, EscalationRule, Message } from "@/lib/app-types"
import type { Knowledge, SalonBooking } from "@/lib/salon/types"
import { findSlots } from "@/lib/salon/slots"
import { addDays, toHHMM, toMin } from "@/lib/salon/time"

const ago = (base: number, mins: number) => new Date(base - mins * 60_000).toISOString()
let n = 0
const id = () => `m${++n}`

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const NAMES = ["Hannah", "Oli", "Zara", "Sam", "Freya", "Kemi", "Rory", "Nadia", "Joe", "Ella", "Ravi", "Sofia", "Max", "Leah", "Tariq", "Ivy"]

/** Upcoming bookings so availability looks like a real, busy salon. */
export function seedBookings(k: Knowledge, today: string, nowMin: number): SalonBooking[] {
  const r = rng(Number(today.replace(/-/g, "")))
  const out: SalonBooking[] = []
  for (let d = -6; d < 12; d++) {
    const date = addDays(today, d)
    for (const st of k.stylists) {
      const fill = d < 0 ? 0.65 : d < 3 ? 0.55 : 0.35
      let guard = 0
      while (guard++ < 14) {
        const own = k.services.filter((s) => s.stylistIds.includes(st.id))
        const svc = own[Math.floor(r() * own.length)]
        const used = out.filter((b) => b.date === date && b.stylistId === st.id).reduce((m, b) => m + toMin(b.end) - toMin(b.start), 0)
        const h = k.hours[new Date(date + "T12:00:00Z").getUTCDay() as 0]
        if (!h.open || used / (toMin(h.end) - toMin(h.start)) > fill) break
        const free = findSlots(k, out, { serviceId: svc.id, fromDate: date, dayOfWeek: new Date(date + "T12:00:00Z").getUTCDay(), stylistId: st.id, limit: 4 }, { date: "1970-01-01", minutes: 0 })
        const pick = free.filter((f) => f.date === date)[Math.floor(r() * 2)]
        if (!pick) break
        out.push({
          id: `seed-${date}-${st.id}-${pick.start}`,
          ref: `HV-${Math.floor(r() * 9000 + 1000)}`,
          serviceId: svc.id,
          stylistId: st.id,
          date,
          start: pick.start,
          end: toHHMM(toMin(pick.start) + svc.durationMin),
          customerName: NAMES[Math.floor(r() * NAMES.length)],
          phone: `07700 900${String(Math.floor(r() * 900) + 100)}`,
          source: r() < 0.62 ? "whatsapp" : r() < 0.7 ? "phone" : "website",
          createdBy: r() < 0.7 ? "ai" : "human",
          status: d < 0 ? "completed" : "confirmed",
          createdAt: new Date(Date.parse(date + "T08:00:00Z") - (2 + Math.floor(r() * 9)) * 86_400_000).toISOString(),
        })
      }
    }
  }
  void nowMin
  return out
}

/** Inbox threads. Fictional customers; numbers in Ofcom's reserved range. */
export function seedConversations(base: number, k: Knowledge, priyaBooking?: SalonBooking): Conversation[] {
  const svc = (sid: string) => k.services.find((s) => s.id === sid)!
  const src = {
    balayage: { id: "svc-balayage", kind: "price" as const, label: "Balayage · from £185" },
    patch: { id: "faq-patch-test", kind: "faq" as const, label: "FAQ · Do I need a patch test" },
    parking: { id: "faq-parking", kind: "faq" as const, label: "FAQ · Is there parking" },
    cut: { id: "svc-cut-finish", kind: "price" as const, label: "Cut & finish · £68" },
    kids: { id: "svc-kids-cut", kind: "price" as const, label: "Kids' cut (under 12) · £22" },
    hours: { id: "hours", kind: "hours" as const, label: "Opening hours" },
    gift: { id: "faq-gift-cards", kind: "faq" as const, label: "FAQ · Do you sell gift cards" },
    slots: { id: "slots", kind: "slots" as const, label: "Live availability" },
  }
  const m = (role: Message["role"], text: string, minsAgo: number, extra: Partial<Message> = {}): Message => ({ id: id(), role, text, at: ago(base, minsAgo), ...extra })
  void svc
  return [
    {
      id: "c-aisha",
      customer: { name: "Aisha Bello", phone: "07700 900184", initials: "AB" },
      mode: "human",
      status: "needs-human",
      handoff: { reason: "medical_or_allergy", summary: "Itchy scalp the day after a colour. Wants to know if it's normal.", at: ago(base, 6) },
      unread: 2,
      tags: ["Colour", "Urgent"],
      messages: [
        m("customer", "Hi, I had my colour done yesterday and my scalp is really itchy today. Is that normal?", 7),
        m("ai", "I'm sorry you're dealing with that. I can't give medical advice, and if you have swelling or trouble breathing please call 999. I've passed this to Jo on the team, who'll reply here shortly.", 6, {
          handoff: { reason: "medical_or_allergy", summary: "Itchy scalp the day after a colour." },
          sources: [{ id: "handoff", kind: "handoff", label: "Handed to Jo" }],
        }),
        m("customer", "Ok thank you. It's not swollen, just itchy", 5),
      ],
    },
    {
      id: "c-priya",
      customer: { name: "Priya Shah", phone: "07700 900233", initials: "PS" },
      mode: "ai",
      status: "resolved",
      unread: 0,
      tags: ["Booked", "Colour"],
      messages: [
        m("customer", "Hey! How much is balayage? My hair's just past my shoulders", 48),
        m("ai", "Balayage starts at £185 and takes about 3 hours, including toner and a finish. Colour needs a free patch test 48 hours before; pop in any time we're open.\nWant me to find you a time?", 47, { sources: [src.balayage, src.patch] }),
        m("customer", "Yes please, ideally a Saturday", 45),
        m("ai", "Theo has these Saturdays free:\n1. Saturday 9am with Theo\n2. Saturday 1pm with Theo\nReply with a number to book.", 44, { sources: [src.balayage, src.slots] }),
        m("customer", "1 please! It's Priya", 41),
        m("ai", priyaBooking ? `You're booked, Priya. Balayage with Theo, Saturday at 9am. Reference ${priyaBooking.ref}.\nRemember the patch test at least 48 hours before. See you then!` : "You're booked, Priya. Balayage with Theo on Saturday at 9am.", 40, {
          sources: [src.patch, { id: `booking-${priyaBooking?.ref ?? "HV-7Q2M"}`, kind: "booking", label: `Booked · ${priyaBooking?.ref ?? "HV-7Q2M"}` }],
          bookingRef: priyaBooking?.ref,
        }),
      ],
    },
    {
      id: "c-chloe",
      customer: { name: "Chloe Reid", phone: "07700 900417", initials: "CR" },
      mode: "human",
      status: "open",
      handoff: { reason: "complaint", summary: "Colour from Saturday has gone brassy. Unhappy.", at: ago(base, 92) },
      unread: 0,
      tags: ["Complaint"],
      messages: [
        m("customer", "My colour from Saturday has gone really brassy already. Pretty disappointed tbh", 95),
        m("ai", "I'm really sorry to hear that. I've passed this to Jo on the team, who'll reply here shortly.", 94, {
          handoff: { reason: "complaint", summary: "Colour from Saturday has gone brassy." },
          sources: [{ id: "handoff", kind: "handoff", label: "Handed to Jo" }],
        }),
        m("human", "Hi Chloe, Jo here. So sorry about that. Theo can tone it for you at no charge. Would Thursday at 6pm work?", 80, { author: "Jo" }),
        m("customer", "Thursday 6 is perfect, thank you", 71),
      ],
    },
    {
      id: "c-dan",
      customer: { name: "Dan Okafor", phone: "07700 900562", initials: "DO" },
      mode: "ai",
      status: "open",
      unread: 1,
      tags: ["Kids"],
      messages: [
        m("customer", "Can I bring my son in for a cut Saturday morning? He's 7", 18),
        m("ai", "Of course. A kids' cut is £22 and takes about 30 minutes. Ines has these Saturday mornings:\n1. Saturday 9am with Ines\n2. Saturday 10:30am with Ines\nReply with a number to book.", 17, { sources: [src.kids, src.slots] }),
      ],
    },
    {
      id: "c-marta",
      customer: { name: "Marta Kowalska", phone: "07700 900618", initials: "MK", language: "Polish" },
      mode: "ai",
      status: "resolved",
      unread: 0,
      tags: ["Polish"],
      messages: [
        m("customer", "Dzień dobry, ile kosztuje strzyżenie z modelowaniem?", 180),
        m("ai", "Dzień dobry! Strzyżenie z modelowaniem kosztuje £68 i trwa około godziny. Czy mam znaleźć dla Pani termin?", 179, { sources: [src.cut] }),
        m("customer", "Dziękuję, napiszę jutro", 170),
      ],
    },
    {
      id: "c-grace",
      customer: { name: "Grace Liu", phone: "07700 900745", initials: "GL" },
      mode: "human",
      status: "needs-human",
      handoff: { reason: "unsure", summary: "Wants a £60 gift card posted to her mum in Leeds. Asked about postage.", at: ago(base, 33) },
      unread: 1,
      tags: ["Gift card"],
      messages: [
        m("customer", "Do you do gift cards? It's for my mum's birthday", 36),
        m("ai", "Yes, any amount from £25. Buy them in the salon or ask us here and we'll send a payment link.", 35, { sources: [src.gift] }),
        m("customer", "Can you post a £60 one to her in Leeds? Is there a postage charge?", 34),
        m("ai", "I don't want to guess on postage, so I've asked Jo on the team to reply here.", 33, {
          handoff: { reason: "unsure", summary: "Wants a £60 gift card posted to Leeds." },
          sources: [src.gift, { id: "handoff", kind: "handoff", label: "Handed to Jo" }],
        }),
      ],
    },
    {
      id: "c-ben",
      customer: { name: "Ben Hughes", phone: "07700 900829", initials: "BH" },
      mode: "ai",
      status: "resolved",
      unread: 0,
      tags: [],
      messages: [
        m("customer", "What time do you close on Thursday?", 260),
        m("ai", "We're open until 8pm on Thursdays.", 259, { sources: [src.hours] }),
      ],
    },
    {
      id: "c-tom",
      customer: { name: "Tom Walsh", phone: "07700 900391", initials: "TW" },
      mode: "ai",
      status: "resolved",
      unread: 0,
      tags: [],
      messages: [
        m("customer", "Is there anywhere to park near you?", 1440),
        m("ai", "No private parking. There's pay-and-display on the next street, and Shoreditch High Street station is a four-minute walk.", 1439, { sources: [src.parking] }),
        m("customer", "Perfect thanks", 1430),
      ],
    },
  ]
}

export const defaultRules: EscalationRule[] = [
  { id: "r-medical", name: "Reactions and anything medical", enabled: true, trigger: "medical", action: "handoff-and-notify", notify: { channel: "whatsapp", to: "Jo (front desk)" } },
  { id: "r-complaint", name: "Complaints and refunds", enabled: true, trigger: "keywords", keywords: ["complain", "refund", "disappointed", "ruined", "rude"], action: "handoff-and-notify", notify: { channel: "email", to: "manager@example.com" } },
  { id: "r-unsure", name: "Baton isn't sure", enabled: true, trigger: "unsure", action: "handoff", notify: { channel: "whatsapp", to: "Jo (front desk)" } },
  { id: "r-after-hours", name: "After hours", enabled: false, trigger: "after-hours", action: "notify", notify: { channel: "email", to: "team@example.com" } },
  { id: "r-no-reply", name: "Human hasn't replied", enabled: true, trigger: "no-reply", minutes: 15, action: "notify", notify: { channel: "sms", to: "Maya (senior stylist)" } },
]

import type { Knowledge, SalonBooking, SlotOffer } from "./types"
import { addDays, toHHMM, toMin, weekday } from "./time"

const BUFFER = 10
const STEP = 15
const MIN_NOTICE = 90

/** Free start times for one stylist on one day. */
export function stylistSlots(k: Knowledge, bookings: SalonBooking[], stylistId: string, date: string, durationMin: number, now: { date: string; minutes: number }) {
  const wd = weekday(date)
  const h = k.hours[wd]
  const stylist = k.stylists.find((s) => s.id === stylistId)
  if (!h?.open || !stylist?.days.includes(wd)) return []
  if (date < now.date) return []
  const busy = bookings
    .filter((b) => b.date === date && b.stylistId === stylistId && b.status !== "cancelled")
    .map((b) => [toMin(b.start), toMin(b.end) + BUFFER] as const)
  const earliest = date === now.date ? now.minutes + MIN_NOTICE : -1
  const out: string[] = []
  for (let s = toMin(h.start); s + durationMin <= toMin(h.end); s += STEP) {
    if (s < earliest) continue
    const e = s + durationMin
    if (busy.some(([b0, b1]) => s < b1 && b0 < e + BUFFER)) continue
    out.push(toHHMM(s))
  }
  return out
}

export interface SlotSearch {
  serviceId: string
  fromDate?: string
  dayOfWeek?: number
  partOfDay?: "morning" | "afternoon" | "evening" | "any"
  stylistId?: string
  limit?: number
}

/**
 * Spread-out suggestions: at most two per day so a customer sees real choice,
 * across the next 14 days.
 */
export function findSlots(k: Knowledge, bookings: SalonBooking[], q: SlotSearch, now: { date: string; minutes: number }): SlotOffer[] {
  const svc = k.services.find((s) => s.id === q.serviceId)
  if (!svc) return []
  const stylists = q.stylistId ? svc.stylistIds.filter((id) => id === q.stylistId) : svc.stylistIds
  const out: SlotOffer[] = []
  const limit = q.limit ?? 4
  const start = q.fromDate && q.fromDate > now.date ? q.fromDate : now.date
  for (let i = 0; i < 14 && out.length < limit; i++) {
    const date = addDays(start, i)
    if (q.dayOfWeek !== undefined && weekday(date) !== q.dayOfWeek) continue
    const perDay: SlotOffer[] = []
    for (const sid of stylists) {
      for (const t of stylistSlots(k, bookings, sid, date, svc.durationMin, now)) {
        const m = toMin(t)
        const part = m < 12 * 60 ? "morning" : m < 17 * 60 ? "afternoon" : "evening"
        if (q.partOfDay && q.partOfDay !== "any" && part !== q.partOfDay) continue
        perDay.push({ date, start: t, end: toHHMM(m + svc.durationMin), stylistId: sid })
      }
    }
    perDay.sort((a, b) => toMin(a.start) - toMin(b.start))
    // Pick an early and a later option on the same day.
    const picks = perDay.length > 1 ? [perDay[0], perDay[Math.floor(perDay.length * 0.6)]] : perDay
    for (const p of picks) if (out.length < limit && !out.some((o) => o.date === p.date && o.start === p.start)) out.push(p)
  }
  return out
}

export function isFree(k: Knowledge, bookings: SalonBooking[], serviceId: string, stylistId: string, date: string, start: string, now: { date: string; minutes: number }) {
  const svc = k.services.find((s) => s.id === serviceId)
  if (!svc) return false
  return stylistSlots(k, bookings, stylistId, date, svc.durationMin, now).includes(start)
}

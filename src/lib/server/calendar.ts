import "server-only"
import type { SalonBooking } from "@/lib/salon/types"

/**
 * Calendar adapter. With CALCOM_API_KEY + CALCOM_EVENT_TYPE_ID set, bookings
 * Baton makes are created in Cal.com; otherwise they stay in the demo store.
 */
export const calendarConfigured = () => Boolean(process.env.CALCOM_API_KEY && process.env.CALCOM_EVENT_TYPE_ID)

function londonToUtc(date: string, hhmm: string) {
  const [y, mo, d] = date.split("-").map(Number)
  const [h, mi] = hhmm.split(":").map(Number)
  const guess = Date.UTC(y, mo - 1, d, h, mi)
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess))
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  return new Date(guess - (Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute")) - guess))
}

export async function pushBooking(b: SalonBooking): Promise<{ status: "demo" | "sent" | "error"; detail: string }> {
  if (!calendarConfigured()) return { status: "demo", detail: "Calendar adapter off (set CALCOM_API_KEY and CALCOM_EVENT_TYPE_ID)." }
  try {
    const res = await fetch("https://api.cal.com/v2/bookings", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CALCOM_API_KEY}`, "cal-api-version": "2024-08-13", "Content-Type": "application/json" },
      body: JSON.stringify({
        start: londonToUtc(b.date, b.start).toISOString(),
        eventTypeId: Number(process.env.CALCOM_EVENT_TYPE_ID),
        attendee: { name: b.customerName, email: `${b.ref.toLowerCase()}@whatsapp.example.com`, timeZone: "Europe/London", language: "en" },
        metadata: { batonRef: b.ref, serviceId: b.serviceId, stylistId: b.stylistId },
      }),
    })
    return res.ok ? { status: "sent", detail: "Created in Cal.com" } : { status: "error", detail: `Cal.com responded ${res.status}` }
  } catch (e) {
    return { status: "error", detail: e instanceof Error ? e.message : "Cal.com request failed" }
  }
}

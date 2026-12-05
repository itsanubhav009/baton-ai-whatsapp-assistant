export const TZ = "Europe/London"

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number)
  return h * 60 + m
}
export const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`

export function londonNow(d: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d)
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00"
  return { date: `${g("year")}-${g("month")}-${g("day")}`, minutes: Number(g("hour")) * 60 + Number(g("minute")) }
}

const parse = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12))
}
const fmt = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
export const addDays = (ymd: string, n: number) => {
  const d = parse(ymd)
  d.setUTCDate(d.getUTCDate() + n)
  return fmt(d)
}
export const weekday = (ymd: string) => parse(ymd).getUTCDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6
export const daysBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86_400_000)

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o })
export const dayLong = (ymd: string) => f({ weekday: "long", day: "numeric", month: "long" }).format(parse(ymd))
export const dayShort = (ymd: string) => f({ weekday: "short", day: "numeric", month: "short" }).format(parse(ymd))
export const weekdayName = (ymd: string) => f({ weekday: "long" }).format(parse(ymd))

export const time12 = (hhmm: string) => {
  const m = toMin(hhmm)
  const h = Math.floor(m / 60)
  const mm = m % 60
  const sfx = h >= 12 ? "pm" : "am"
  const h12 = h % 12 === 0 ? 12 : h % 12
  return mm ? `${h12}:${String(mm).padStart(2, "0")}${sfx}` : `${h12}${sfx}`
}

export const relativeDay = (ymd: string, today: string) => {
  const d = daysBetween(today, ymd)
  if (d === 0) return "today"
  if (d === 1) return "tomorrow"
  if (d < 7) return weekdayName(ymd)
  return dayShort(ymd)
}

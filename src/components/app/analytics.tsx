"use client"

import { useReducedMotionSafe as useReducedMotion } from "@/lib/use-reduced-motion"
import { NumberTicker } from "@/components/ui/number-ticker"

/** Deterministic sample series: clearly labelled, never presented as results. */
function series(n: number, seed: number) {
  let a = seed
  const r = () => ((a = (a * 9301 + 49297) % 233280) / 233280)
  return Array.from({ length: n }, (_, i) => Math.round(38 + 22 * Math.sin((i + 2) / 2.2) + r() * 18 + (i % 7 === 5 ? 14 : 0)))
}

const convs = series(14, 7)
const booked = convs.map((v, i) => Math.round(v * (0.22 + ((i * 7) % 10) / 100)))
const intents = [
  { l: "Price questions", v: 34 },
  { l: "Booking", v: 29 },
  { l: "Hours & location", v: 14 },
  { l: "Reschedule / cancel", v: 11 },
  { l: "Patch tests", v: 7 },
  { l: "Handed to a person", v: 5 },
]
const reasons = [
  { l: "Not sure", v: 41, c: "var(--bt-muted)" },
  { l: "Complaint", v: 27, c: "var(--bt-amber)" },
  { l: "Medical", v: 18, c: "var(--bt-red)" },
  { l: "Asked for a person", v: 14, c: "var(--bt-human)" },
]

export function Analytics() {
  const reduce = useReducedMotion()
  const kpis = [
    { label: "Conversations", value: convs.reduce((a, b) => a + b, 0), suffix: "", sub: "last 14 days" },
    { label: "Booked by Baton", value: booked.reduce((a, b) => a + b, 0), suffix: "", sub: "appointments" },
    { label: "Handled without a person", value: 87, suffix: "%", sub: "of conversations" },
    { label: "Median first reply", value: 6, suffix: "s", sub: "seconds" },
  ]
  const max = Math.max(...convs)
  const offsets = reasons.map((_, i) => reasons.slice(0, i).reduce((a, r) => a + r.v, 0))
  return (
    <div className="space-y-8 px-4 py-6 lg:px-8">
      <p className="inline-flex items-center gap-2 rounded-[6px] border border-amber/40 bg-amber-soft px-3 py-2 font-mono text-xs text-amber" data-testid="sample-data-label">
        Sample data · these figures illustrate the dashboard and are not results from a real business
      </p>
      <dl className="grid gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-black p-5">
            <dt className="bt-label">{k.label}</dt>
            <dd className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-text bt-tnum">
              {reduce ? k.value : <NumberTicker value={k.value} className="text-text" />}{k.suffix}
              <span className="mt-1 block text-sm font-normal tracking-normal text-muted">{k.sub}</span>
            </dd>
          </div>
        ))}
      </dl>

      <section className="bt-glass p-5" aria-labelledby="daily">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="daily" className="font-semibold text-text">Conversations per day</h2>
          <p className="flex items-center gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[2px] bg-ink-600" />Conversations</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[2px] bg-lime" />Booked by Baton</span>
          </p>
        </div>
        <div className="mt-6 flex h-48 items-end gap-1.5 sm:gap-2.5" role="img" aria-label={`Bar chart of sample conversations per day over 14 days, from ${Math.min(...convs)} to ${max}.`}>
          {convs.map((v, i) => (
            <div key={i} className="relative flex h-full flex-1 flex-col justify-end">
              <div className="w-full rounded-t-[3px] bg-ink-600" style={{ height: `${(v / max) * 100}%` }}>
                <div className="absolute bottom-0 w-full rounded-t-[3px] bg-lime" style={{ height: `${(booked[i] / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[0.6875rem] text-muted"><span>14 days ago</span><span>Today</span></div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="bt-glass p-5" aria-labelledby="intents">
          <h2 id="intents" className="font-semibold text-text">What customers ask about</h2>
          <ul className="mt-5 space-y-3">
            {intents.map((x) => (
              <li key={x.l}>
                <div className="flex justify-between text-sm"><span className="text-text">{x.l}</span><span className="font-mono text-muted">{x.v}%</span></div>
                <div className="mt-1.5 h-2 rounded-full bg-ink-600"><div className="h-full rounded-full bg-lime" style={{ width: `${x.v * 2.5}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
        <section className="bt-glass p-5" aria-labelledby="reasons">
          <h2 id="reasons" className="font-semibold text-text">Why chats were handed to a person</h2>
          <div className="mt-5 flex items-center gap-6">
            <svg viewBox="0 0 42 42" className="size-36 shrink-0 -rotate-90" role="img" aria-label="Donut chart of hand-off reasons in the sample data">
              {reasons.map((r, i) => (
                <circle key={r.l} cx="21" cy="21" r="15.9" fill="none" stroke={r.c} strokeWidth="6" strokeDasharray={`${r.v} ${100 - r.v}`} strokeDashoffset={-offsets[i]} />
              ))}
            </svg>
            <ul className="space-y-2 text-sm">
              {reasons.map((r) => (
                <li key={r.l} className="flex items-center gap-2"><span className="size-2.5 rounded-[2px]" style={{ background: r.c }} aria-hidden="true" /><span className="text-text">{r.l}</span><span className="font-mono text-muted">{r.v}%</span></li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  )
}

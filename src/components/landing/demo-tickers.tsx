"use client"

import { useReducedMotionSafe as useReducedMotion } from "@/lib/use-reduced-motion"
import { NumberTicker } from "@/components/ui/number-ticker"
import { useApp } from "@/lib/store"
import { defaultKnowledge } from "@/lib/salon/data"

/** Honest numbers about the demo itself, not results. */
export function DemoTickers() {
  const app = useApp()
  const reduce = useReducedMotion()
  const k = app?.knowledge ?? defaultKnowledge
  const items = [
    { value: k.services.length, label: "services in the price list" },
    { value: k.faq.length, label: "FAQ answers Baton can cite" },
    { value: k.languages.length, label: "languages it replies in" },
    { value: 4, label: "tools: prices, slots, book, hand off" },
  ]
  return (
    <dl className="grid grid-cols-2 border-y border-line md:grid-cols-4">
      {items.map((i, idx) => (
        <div key={i.label} className={`px-5 py-7 ${idx % 2 ? "border-l border-line" : ""} ${idx >= 2 ? "border-t border-line md:border-t-0" : ""} ${idx === 2 ? "md:border-l" : ""}`}>
          <dt className="sr-only">{i.label}</dt>
          <dd>
            <span className="block text-5xl font-semibold tracking-[-0.05em] text-text bt-tnum">
              {reduce ? i.value : <NumberTicker value={i.value} className="text-text" />}
            </span>
            <span className="mt-2 block text-sm text-muted">{i.label}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

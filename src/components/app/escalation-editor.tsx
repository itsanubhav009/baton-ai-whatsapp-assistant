"use client"

import { AppSkeleton } from "./app-skeleton"
import { useMemo, useState } from "react"
import { Mail, MessageCircle, Smartphone } from "lucide-react"
import { toast } from "@heroui/react"
import { actions, useApp } from "@/lib/store"
import type { EscalationRule } from "@/lib/app-types"
import { BtSwitch } from "./bt-switch"
import { cn } from "@/lib/utils"

const describe: Record<EscalationRule["trigger"], string> = {
  keywords: "Message contains any of these words",
  medical: "Customer describes a reaction, allergy or anything medical",
  unsure: "Baton isn't confident in an answer",
  "after-hours": "Message arrives outside opening hours",
  "repeat-customer-upset": "A returning customer sounds upset",
  "no-reply": "A person hasn't replied after a handed-off message",
}
const icons = { whatsapp: MessageCircle, email: Mail, sms: Smartphone }
const MEDICAL = /allerg|reaction|rash|burn|itch|swell|bleed|sore scalp/i

export function EscalationEditor() {
  const app = useApp()
  const [test, setTest] = useState("My scalp is itchy and red after my colour, I want a refund")
  const fired = useMemo(() => {
    if (!app) return []
    return app.rules.filter((r) => {
      if (!r.enabled) return false
      if (r.trigger === "medical") return MEDICAL.test(test)
      if (r.trigger === "keywords") return (r.keywords ?? []).some((w) => test.toLowerCase().includes(w.toLowerCase()))
      return false
    })
  }, [app, test])
  if (!app) return <AppSkeleton />
  const set = (id: string, patch: Partial<EscalationRule>) => actions.setRules(app.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  return (
    <div className="grid gap-8 px-4 py-6 lg:px-8 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <ul className="space-y-3">
        {app.rules.map((r) => {
          const Icon = icons[r.notify.channel]
          return (
            <li key={r.id} className={cn("bt-glass p-5 transition-opacity", !r.enabled && "opacity-60")} data-testid="rule">
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-text">{r.name}</h2>
                  <p className="mt-1 text-sm text-muted">{describe[r.trigger]}{r.trigger === "no-reply" && r.minutes ? ` (${r.minutes} minutes)` : ""}</p>
                </div>
                <BtSwitch isSelected={r.enabled} onChange={(v) => { set(r.id, { enabled: v }); toast(`${r.name}: ${v ? "on" : "off"}`) }} label={`${r.name} rule`} hideLabel />
              </div>
              {r.trigger === "keywords" && (
                <label className="mt-4 block text-sm font-medium text-text">
                  Words
                  <input className="mt-1.5 h-11 w-full rounded-[6px] border border-line-strong bg-ink-800 px-3 font-mono text-base text-text focus-visible:border-lime focus-visible:outline-none md:text-sm" value={(r.keywords ?? []).join(", ")} onChange={(e) => set(r.id, { keywords: e.target.value.split(",").map((w) => w.trim()).filter(Boolean) })} />
                </label>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="rounded-[4px] border border-line-strong px-2 py-1 font-mono text-[0.6875rem] text-muted">
                  {r.action === "handoff" ? "Hand to a person" : r.action === "notify" ? "Notify" : "Hand off + notify"}
                </span>
                <span className="inline-flex items-center gap-1.5 text-muted"><Icon className="size-4" aria-hidden="true" />{r.notify.to}</span>
                <label className="ml-auto flex items-center gap-2 text-muted">
                  <span className="sr-only">Notify by</span>
                  <select value={r.notify.channel} onChange={(e) => set(r.id, { notify: { ...r.notify, channel: e.target.value as EscalationRule["notify"]["channel"] } })} className="h-11 rounded-[6px] border border-line-strong bg-ink-800 px-2 text-sm text-text">
                    <option value="whatsapp">WhatsApp</option>
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                  </select>
                </label>
              </div>
            </li>
          )
        })}
      </ul>
      <aside className="xl:sticky xl:top-20 xl:self-start">
        <div className="bt-glass p-5">
          <h2 className="font-semibold text-text">Test a message</h2>
          <p className="mt-1 text-sm text-muted">See which rules would fire before a customer sends it.</p>
          <label htmlFor="rule-test" className="sr-only">Test message</label>
          <textarea id="rule-test" rows={4} value={test} onChange={(e) => setTest(e.target.value)} className="mt-3 w-full rounded-[6px] border border-line-strong bg-ink-800 p-3 text-base text-text focus-visible:border-lime focus-visible:outline-none md:text-sm" />
          <div className="mt-3" aria-live="polite" data-testid="rule-test-result">
            {fired.length === 0 ? (
              <p className="rounded-[6px] bg-lime-soft px-3 py-2 text-sm text-lime">No rules fire. Baton would answer this itself.</p>
            ) : (
              <ul className="space-y-2">
                {fired.map((r) => (
                  <li key={r.id} className="rounded-[6px] bg-amber-soft px-3 py-2 text-sm text-amber">
                    <span className="font-semibold">{r.name}</span> → {r.action === "notify" ? "notify" : "hand to a person"}, {r.notify.channel} to {r.notify.to}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </aside>
    </div>
  )
}

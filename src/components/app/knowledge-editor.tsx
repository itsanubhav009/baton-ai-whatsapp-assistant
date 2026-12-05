"use client"

import { AppSkeleton } from "./app-skeleton"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Plus, Trash2 } from "lucide-react"
import { Button, Tabs, toast } from "@heroui/react"
import { actions, useApp } from "@/lib/store"
import type { Knowledge, Service, Tone, Weekday } from "@/lib/salon/types"
import { defaultKnowledge } from "@/lib/salon/data"
import { BtSwitch } from "./bt-switch"
import { cn } from "@/lib/utils"

const DAYS: { d: Weekday; l: string }[] = [
  { d: 1, l: "Monday" }, { d: 2, l: "Tuesday" }, { d: 3, l: "Wednesday" }, { d: 4, l: "Thursday" }, { d: 5, l: "Friday" }, { d: 6, l: "Saturday" }, { d: 0, l: "Sunday" },
]
const TIMES = Array.from({ length: 29 }, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`)
const LANGS = ["English", "Spanish", "Polish", "French", "Arabic", "Hindi", "Portuguese", "Italian"]
const field = "h-11 w-full rounded-[6px] border border-line-strong bg-ink-800 px-3 text-base text-text placeholder:text-muted focus-visible:border-lime focus-visible:outline-none md:text-sm"
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "item"

export function KnowledgeEditor() {
  const app = useApp()
  const [k, setK] = useState<Knowledge | null>(null)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start editing from the saved knowledge once it loads
    if (app && !k) setK(app.knowledge)
  }, [app, k])
  if (!app || !k) return <AppSkeleton />

  const dirty = JSON.stringify(k) !== JSON.stringify(app.knowledge)
  const setSvc = (i: number, patch: Partial<Service>) => setK({ ...k, services: k.services.map((s, j) => (j === i ? { ...s, ...patch } : s)) })

  return (
    <div className="px-4 py-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Button variant="primary" isDisabled={!dirty} onPress={() => { actions.setKnowledge(k); toast.success("Knowledge saved", { description: "Baton answers with these details from now on." }) }} data-testid="save-knowledge">
          Save changes
        </Button>
        <Button variant="secondary" isDisabled={!dirty} onPress={() => setK(app.knowledge)}>Discard</Button>
        <Button variant="ghost" onPress={() => setK(defaultKnowledge)}>Restore sample salon</Button>
        <Link href="/#try" className="ml-auto text-sm font-semibold text-lime underline-offset-4 hover:underline">Test it in the phone →</Link>
      </div>

      <Tabs aria-label="Knowledge base sections" defaultSelectedKey="services">
        <Tabs.ListContainer className="overflow-x-auto">
          <Tabs.List aria-label="Sections" className="inline-flex gap-1 rounded-[8px] border border-line bg-ink-900 p-1">
            {[
              ["services", "Services & prices"],
              ["hours", "Hours"],
              ["faq", "FAQ"],
              ["tone", "Tone & languages"],
            ].map(([id, l]) => (
              <Tabs.Tab key={id} id={id} className="relative min-h-10 rounded-[6px] px-3.5 text-sm font-medium text-muted outline-none data-[selected=true]:text-black data-[focus-visible=true]:ring-2 data-[focus-visible=true]:ring-lime">
                <span className="relative z-10">{l}</span>
                <Tabs.Indicator className="absolute inset-0 rounded-[6px] bg-lime" />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>

        <Tabs.Panel id="services" className="mt-6">
          <div className="overflow-x-auto rounded-[10px] border border-line">
            <table className="w-full min-w-[44rem] text-sm">
              <caption className="sr-only">Services and prices</caption>
              <thead className="bg-ink-900 text-left">
                <tr className="border-b border-line">
                  {["Service", "Category", "Minutes", "Price (£)", "From?", "Citation id", ""].map((h) => <th key={h} scope="col" className="px-3 py-2.5 bt-label font-normal">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {k.services.map((s, i) => (
                  <tr key={s.id}>
                    <td className="px-3 py-2"><input aria-label="Service name" className={field} value={s.name} onChange={(e) => setSvc(i, { name: e.target.value })} /></td>
                    <td className="px-3 py-2">
                      <select aria-label="Category" className={field} value={s.category} onChange={(e) => setSvc(i, { category: e.target.value as Service["category"] })}>
                        {["Cuts", "Colour", "Styling", "Treatments"].map((c) => <option key={c}>{c}</option>)}
                      </select>
                    </td>
                    <td className="w-24 px-3 py-2"><input aria-label="Duration in minutes" inputMode="numeric" className={field} value={s.durationMin} onChange={(e) => setSvc(i, { durationMin: Math.max(10, Math.min(480, Number(e.target.value.replace(/\D/g, "")) || 10)) })} /></td>
                    <td className="w-28 px-3 py-2"><input aria-label="Price in pounds" inputMode="decimal" className={field} value={s.pricePence / 100} onChange={(e) => setSvc(i, { pricePence: Math.round((Number(e.target.value.replace(/[^\d.]/g, "")) || 0) * 100) })} data-testid={`price-${s.id}`} /></td>
                    <td className="px-3 py-2"><BtSwitch isSelected={s.priceFrom} onChange={(v) => setSvc(i, { priceFrom: v })} label={`${s.name} price is a starting price`} hideLabel /></td>
                    <td className="px-3 py-2 font-mono text-xs text-muted">{s.id}</td>
                    <td className="px-3 py-2">
                      <button type="button" aria-label={`Remove ${s.name}`} onClick={() => setK({ ...k, services: k.services.filter((_, j) => j !== i) })} disabled={k.services.length <= 1} className="grid size-11 place-items-center rounded-[6px] text-muted hover:text-red disabled:opacity-30">
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button variant="secondary" className="mt-4" onPress={() => {
            const name = "New service"
            setK({ ...k, services: [...k.services, { id: `svc-${slug(name)}-${k.services.length}`, name, category: "Cuts", durationMin: 30, pricePence: 3000, priceFrom: false, stylistIds: [k.stylists[0].id] }] })
          }}>
            <Plus className="size-4" aria-hidden="true" /> Add service
          </Button>
        </Tabs.Panel>

        <Tabs.Panel id="hours" className="mt-6">
          <ul className="max-w-2xl divide-y divide-line rounded-[10px] border border-line">
            {DAYS.map(({ d, l }) => {
              const h = k.hours[d]
              const set = (patch: Partial<typeof h>) => setK({ ...k, hours: { ...k.hours, [d]: { ...h, ...patch } } })
              return (
                <li key={d} className="flex flex-wrap items-center gap-3 px-4 py-2">
                  <span className="w-28 font-medium text-text">{l}</span>
                  <BtSwitch isSelected={h.open} onChange={(v) => set({ open: v })} label={`Open on ${l}`} hideLabel />
                  {h.open ? (
                    <span className="flex items-center gap-2">
                      <select aria-label={`${l} opens`} className={cn(field, "w-28")} value={h.start} onChange={(e) => set({ start: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select>
                      <span className="text-muted">to</span>
                      <select aria-label={`${l} closes`} className={cn(field, "w-28")} value={h.end} onChange={(e) => set({ end: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select>
                    </span>
                  ) : (
                    <span className="text-sm text-muted">Closed</span>
                  )}
                </li>
              )
            })}
          </ul>
        </Tabs.Panel>

        <Tabs.Panel id="faq" className="mt-6">
          <ul className="max-w-3xl space-y-3">
            {k.faq.map((f, i) => (
              <li key={f.id} className="bt-glass p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-muted">[[{f.id}]]</span>
                  <button type="button" aria-label={`Remove ${f.q}`} onClick={() => setK({ ...k, faq: k.faq.filter((_, j) => j !== i) })} className="grid size-11 place-items-center rounded-[6px] text-muted hover:text-red"><Trash2 className="size-4" /></button>
                </div>
                <label className="mt-1 block text-sm font-medium text-text">Question<input className={cn(field, "mt-1.5")} value={f.q} onChange={(e) => setK({ ...k, faq: k.faq.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} /></label>
                <label className="mt-3 block text-sm font-medium text-text">Answer<textarea rows={2} className={cn(field, "mt-1.5 h-auto py-2.5")} value={f.a} onChange={(e) => setK({ ...k, faq: k.faq.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} /></label>
              </li>
            ))}
          </ul>
          <Button variant="secondary" className="mt-4" onPress={() => setK({ ...k, faq: [...k.faq, { id: `faq-custom-${k.faq.length + 1}`, q: "New question?", a: "Your answer." }] })}>
            <Plus className="size-4" aria-hidden="true" /> Add question
          </Button>
        </Tabs.Panel>

        <Tabs.Panel id="tone" className="mt-6">
          <div className="grid max-w-3xl gap-6">
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-text">Tone</legend>
              <div className="grid gap-2 sm:grid-cols-3">
                {(["warm", "professional", "playful"] as Tone[]).map((t) => (
                  <label key={t} className={cn("flex min-h-16 cursor-pointer flex-col justify-center rounded-[8px] border p-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-lime", k.tone === t ? "border-lime bg-lime-soft" : "border-line-strong hover:bg-white/[0.03]")}>
                    <input type="radio" name="tone" className="sr-only" checked={k.tone === t} onChange={() => setK({ ...k, tone: t })} />
                    <span className="font-semibold capitalize text-text">{t}</span>
                    <span className="text-xs text-muted">{t === "warm" ? "Friendly, like a good receptionist" : t === "professional" ? "Calm and efficient" : "Upbeat and light"}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <BtSwitch isSelected={k.emoji} onChange={(v) => setK({ ...k, emoji: v })} label="Allow one emoji per message" />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-text">Hand chats to<input className={cn(field, "mt-1.5")} value={k.handoffName} onChange={(e) => setK({ ...k, handoffName: e.target.value.slice(0, 30) || "the team" })} /></label>
              <label className="block text-sm font-medium text-text">Business name<input className={cn(field, "mt-1.5")} value={k.businessName} onChange={(e) => setK({ ...k, businessName: e.target.value.slice(0, 60) })} /></label>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-text">Reply in</legend>
              <div className="flex flex-wrap gap-2">
                {LANGS.map((l) => {
                  const on = k.languages.includes(l)
                  return (
                    <button key={l} type="button" aria-pressed={on} onClick={() => setK({ ...k, languages: on ? k.languages.filter((x) => x !== l).length ? k.languages.filter((x) => x !== l) : k.languages : [...k.languages, l] })} className={cn("min-h-10 rounded-[6px] border px-3 text-sm", on ? "border-lime bg-lime text-black" : "border-line-strong text-muted hover:text-text")}>
                      {l}
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-xs text-muted">Live AI mode replies in these languages. The scripted demo answers in English.</p>
            </fieldset>
          </div>
        </Tabs.Panel>
      </Tabs>
    </div>
  )
}

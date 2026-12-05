"use client"

import { AppSkeleton } from "./app-skeleton"
import { useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "@heroui/react"
import { actions, useApp } from "@/lib/store"
import { formatPrice } from "@/lib/salon/data"
import { dayLong, londonNow, time12 } from "@/lib/salon/time"
import { cn } from "@/lib/utils"

type F = "all" | "ai" | "human"

export function BookingsList() {
  const app = useApp()
  const [f, setF] = useState<F>("all")
  const groups = useMemo(() => {
    if (!app) return []
    const today = londonNow().date
    const list = app.bookings
      .filter((b) => b.date >= today && b.status !== "cancelled")
      .filter((b) => (f === "all" ? true : b.createdBy === f))
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
    const by = new Map<string, typeof list>()
    for (const b of list) by.set(b.date, [...(by.get(b.date) ?? []), b])
    return [...by.entries()].slice(0, 10)
  }, [app, f])
  if (!app) return <AppSkeleton />
  const k = app.knowledge
  const total = groups.reduce((n, [, l]) => n + l.length, 0)
  const byAi = app.bookings.filter((b) => b.createdBy === "ai" && b.status !== "cancelled").length

  return (
    <div className="px-4 py-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-[8px] border border-line bg-ink-900 p-1" role="tablist" aria-label="Who made the booking">
          {([["all", "All"], ["ai", "Made by Baton"], ["human", "Made by the team"]] as [F, string][]).map(([v, l]) => (
            <button key={v} role="tab" aria-selected={f === v} type="button" onClick={() => setF(v)} className={cn("min-h-10 rounded-[6px] px-3 text-sm font-medium", f === v ? "bg-lime text-black" : "text-muted hover:text-text")}>{l}</button>
          ))}
        </div>
        <p className="font-mono text-xs text-muted">{total} upcoming · {byAi} made by Baton in total</p>
      </div>
      {groups.length === 0 ? (
        <p className="rounded-[10px] border border-dashed border-line-strong p-10 text-center text-muted">No upcoming bookings for this filter.</p>
      ) : (
        <div className="space-y-8">
          {groups.map(([date, list]) => (
            <section key={date} aria-labelledby={`d-${date}`}>
              <h2 id={`d-${date}`} className="mb-3 font-semibold text-text">{dayLong(date)} <span className="font-mono text-xs font-normal text-muted">· {list.length}</span></h2>
              <ul className="divide-y divide-line overflow-hidden rounded-[10px] border border-line">
                {list.map((b) => {
                  const svc = k.services.find((s) => s.id === b.serviceId)
                  const st = k.stylists.find((s) => s.id === b.stylistId)
                  return (
                    <li key={b.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3", b.conversationId === "c-demo" && "bg-lime-soft")} data-testid="booking-row">
                      <span className="w-16 font-mono text-sm text-text">{time12(b.start)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-text">{b.customerName} · {svc?.name ?? "Service"}</span>
                        <span className="block text-sm text-muted">{st?.name} · {svc ? formatPrice(svc.pricePence, svc.priceFrom) : ""} · {b.ref}</span>
                      </span>
                      <span className={cn("rounded-[4px] px-1.5 py-0.5 font-mono text-[0.625rem]", b.createdBy === "ai" ? "border border-lime/50 text-lime" : "bg-human text-black")}>{b.createdBy === "ai" ? "Baton" : "Team"}</span>
                      <span className="font-mono text-[0.6875rem] text-muted">{b.source}</span>
                      {b.conversationId && <Link href={`/app?c=${b.conversationId}`} className="inline-flex min-h-11 items-center text-sm text-lime underline-offset-4 hover:underline">Chat</Link>}
                      <button type="button" onClick={() => { actions.cancelBooking(b.id); toast("Booking cancelled") }} className="min-h-11 rounded-[6px] px-2 text-sm text-muted hover:text-red">Cancel</button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}

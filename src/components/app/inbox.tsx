"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, CalendarCheck2, CheckCheck, Search, SendHorizontal, UserRound } from "lucide-react"
import { toast } from "@heroui/react"
import { actions, useApp } from "@/lib/store"
import type { Conversation } from "@/lib/app-types"
import type { Source } from "@/lib/assistant/types"
import { ChatMessage } from "@/components/chat/message"
import { SourceChips } from "@/components/chat/source-chips"
import { BtSwitch } from "./bt-switch"
import { formatPrice } from "@/lib/salon/data"
import { dayShort, time12 } from "@/lib/salon/time"
import { cn } from "@/lib/utils"

type Filter = "all" | "needs" | "ai" | "booked"

/** Short preview text (long hidden text also inflates LCP size). */
const snippet = (t: string) => (t.length > 64 ? `${t.slice(0, 62).trimEnd()}…` : t)

const rel = (iso: string) => {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60_000)
  if (mins < 1) return "now"
  if (mins < 60) return `${mins}m`
  if (mins < 1440) return `${Math.round(mins / 60)}h`
  return `${Math.round(mins / 1440)}d`
}

export function Inbox() {
  const app = useApp()
  const params = useSearchParams()
  const router = useRouter()
  const selected = params.get("c")
  const [filter, setFilter] = useState<Filter>("all")
  const [q, setQ] = useState("")

  const convs = useMemo(() => {
    if (!app) return []
    const last = (c: Conversation) => c.messages.at(-1)?.at ?? ""
    return [...app.conversations]
      .sort((a, b) => (b.status === "needs-human" ? 1 : 0) - (a.status === "needs-human" ? 1 : 0) || last(b).localeCompare(last(a)))
      .filter((c) => (filter === "needs" ? c.status === "needs-human" : filter === "ai" ? c.mode === "ai" : filter === "booked" ? c.tags.includes("Booked") : true))
      .filter((c) => !q.trim() || `${c.customer.name} ${c.messages.map((m) => m.text).join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()))
  }, [app, filter, q])

  if (!app) return <InboxSkeleton />

  const current = app.conversations.find((c) => c.id === selected) ?? null
  const open = (id: string | null) => router.replace(id ? `/app?c=${id}` : "/app", { scroll: false })
  const counts = {
    all: app.conversations.length,
    needs: app.conversations.filter((c) => c.status === "needs-human").length,
    ai: app.conversations.filter((c) => c.mode === "ai").length,
    booked: app.conversations.filter((c) => c.tags.includes("Booked")).length,
  }

  return (
    <div className="grid min-h-[calc(100dvh-3.5rem)] flex-1 lg:h-[calc(100dvh-3.5rem)] lg:min-h-0 lg:grid-cols-[22rem_minmax(0,1fr)] lg:overflow-hidden xl:grid-cols-[22rem_minmax(0,1fr)_19rem]">
      {/* List */}
      <section aria-label="Conversations" className={cn("flex min-h-0 flex-col border-r border-line", current && "max-lg:hidden")}>
        <div className="space-y-3 border-b border-line p-4">
          <div className="flex items-baseline justify-between">
            <h1 className="text-xl font-semibold tracking-[-0.03em] text-text">Inbox</h1>
            <span className="font-mono text-xs text-muted">{counts.needs} need a person</span>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" aria-label="Search conversations" className="h-11 w-full rounded-[6px] border border-line-strong bg-ink-800 pr-3 pl-9 text-base text-text placeholder:text-muted focus-visible:border-lime focus-visible:outline-none md:text-sm" />
          </div>
          <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]" role="tablist" aria-label="Filter conversations">
            {(
              [
                ["all", "All"],
                ["needs", "Needs a person"],
                ["ai", "Baton"],
                ["booked", "Booked"],
              ] as [Filter, string][]
            ).map(([v, l]) => (
              <button key={v} role="tab" aria-selected={filter === v} type="button" onClick={() => setFilter(v)} className={cn("min-h-9 shrink-0 rounded-[5px] px-2.5 text-xs font-medium", filter === v ? "bg-text text-black" : "text-muted hover:bg-white/[0.05] hover:text-text")}>
                {l} <span className="font-mono opacity-70">{counts[v]}</span>
              </button>
            ))}
          </div>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto" data-testid="conversation-list">
          {convs.length === 0 && <li className="p-6 text-center text-sm text-muted">No conversations match.</li>}
          {convs.map((c) => {
            const last = c.messages.at(-1)
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => {
                    open(c.id)
                    actions.markRead(c.id)
                  }}
                  aria-current={c.id === selected ? "true" : undefined}
                  className={cn("flex w-full gap-3 border-b border-line px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03]", c.id === selected && "bg-white/[0.05] shadow-[inset_2px_0_0_var(--bt-lime)]")}
                >
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-full font-mono text-xs font-bold", c.demo ? "bg-lime text-black" : "bg-ink-600 text-text")} aria-hidden="true">{c.customer.initials}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold text-text">{c.customer.name}</span>
                      <span className="ml-auto shrink-0 font-mono text-[0.6875rem] text-muted">{last ? rel(last.at) : ""}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-muted">{last ? snippet(`${last.role === "ai" ? "Baton: " : last.role === "human" ? "You: " : ""}${last.text}`) : "No messages yet"}</span>
                    <span className="mt-1.5 flex items-center gap-1.5">
                      <ModeBadge c={c} />
                      {c.tags.slice(0, 2).map((t) => <span key={t} className="rounded-[4px] border border-line px-1.5 py-0.5 font-mono text-[0.625rem] text-muted">{t}</span>)}
                      {c.unread > 0 && <span className="ml-auto size-2 rounded-full bg-lime" aria-label={`${c.unread} unread`} />}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Thread */}
      {current ? <Thread key={current.id} c={current} onBack={() => open(null)} handoffTo={app.knowledge.handoffName} /> : <EmptyThread />}

      {/* Details */}
      {current && <Details c={current} />}
    </div>
  )
}

function ModeBadge({ c }: { c: Conversation }) {
  if (c.status === "needs-human") return <span className="rounded-[4px] bg-amber px-1.5 py-0.5 font-mono text-[0.625rem] font-bold text-black">Needs a person</span>
  if (c.mode === "human") return <span className="rounded-[4px] bg-human px-1.5 py-0.5 font-mono text-[0.625rem] font-bold text-black">Person</span>
  return <span className="rounded-[4px] border border-lime/50 px-1.5 py-0.5 font-mono text-[0.625rem] text-lime">Baton</span>
}

function Thread({ c, onBack, handoffTo }: { c: Conversation; onBack: () => void; handoffTo: string }) {
  const [draft, setDraft] = useState("")
  const end = useRef<HTMLDivElement>(null)
  const [seen] = useState(() => c.messages.length)
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" })
  }, [c.messages.length])

  return (
    <section aria-label={`Conversation with ${c.customer.name}`} className="flex min-h-0 flex-col bt-grid-bg max-lg:min-h-[calc(100dvh-7.5rem)]">
      <div className="flex items-center gap-3 border-b border-line bg-black/95 px-3 py-2.5 sm:px-4">
        <button type="button" onClick={onBack} className="grid size-11 place-items-center rounded-[6px] text-muted hover:text-text lg:hidden" aria-label="Back to conversations">
          <ArrowLeft className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold text-text">{c.customer.name}</h2>
          <p className="truncate font-mono text-[0.6875rem] text-muted">{c.customer.phone}{c.customer.language ? ` · ${c.customer.language}` : ""}</p>
        </div>
        <div className="flex items-center gap-2 rounded-[6px] border border-line bg-ink-900 pr-1 pl-3">
          <span className={cn("font-mono text-[0.6875rem] uppercase", c.mode === "ai" ? "text-lime" : "text-human")}>{c.mode === "ai" ? "Baton" : "Person"}</span>
          <BtSwitch
            isSelected={c.mode === "ai"}
            onChange={(on) => {
              actions.setMode(c.id, on ? "ai" : "human")
              toast(on ? "Baton is replying to this chat" : "You've taken over this chat")
            }}
            label="Baton replies automatically"
            hideLabel
            testId="mode-switch"
          />
        </div>
      </div>
      {c.status === "needs-human" && c.handoff && (
        <div className="flex items-start gap-3 border-b border-amber/30 bg-amber-soft px-4 py-3 text-sm" role="status">
          <UserRound className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden="true" />
          <p className="flex-1 text-text"><span className="font-semibold text-amber">Needs a person.</span> {c.handoff.summary}</p>
        </div>
      )}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-5 sm:px-6" data-testid="thread">
        {c.messages.map((m, i) => <ChatMessage key={m.id} m={m} handoffTo={handoffTo} animateHandoff={i >= seen} />)}
        <div ref={end} />
      </div>
      <div className="border-t border-line bg-black/95 p-3 sm:p-4">
        {c.mode === "ai" ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">Baton is replying to this chat. Take over to answer yourself.</p>
            <button type="button" onClick={() => actions.setMode(c.id, "human")} className="min-h-11 rounded-[6px] bg-human px-4 text-sm font-semibold text-black">Take over</button>
          </div>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (!draft.trim()) return
              actions.addHumanMessage(c.id, draft.trim(), handoffTo)
              setDraft("")
            }}
          >
            <label htmlFor="reply" className="sr-only">Reply as {handoffTo}</label>
            <textarea id="reply" value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} placeholder={`Reply as ${handoffTo}`} className="max-h-40 min-h-11 flex-1 resize-none rounded-[6px] border border-line-strong bg-ink-800 px-3.5 py-2.5 text-base text-text placeholder:text-muted focus-visible:border-lime focus-visible:outline-none md:text-sm" />
            <button type="submit" disabled={!draft.trim()} className="grid size-11 place-items-center rounded-[6px] bg-human text-black disabled:opacity-40" aria-label="Send reply">
              <SendHorizontal className="size-5" />
            </button>
            {c.status !== "resolved" && (
              <button type="button" onClick={() => { actions.resolve(c.id); toast.success("Marked as resolved") }} className="hidden min-h-11 items-center gap-1.5 rounded-[6px] border border-line-strong px-3 text-sm text-text sm:inline-flex">
                <CheckCheck className="size-4" aria-hidden="true" /> Resolve
              </button>
            )}
          </form>
        )}
      </div>
    </section>
  )
}

function Details({ c }: { c: Conversation }) {
  const app = useApp()!
  const booking = app.bookings.find((b) => b.conversationId === c.id && b.status === "confirmed")
  const svc = booking ? app.knowledge.services.find((s) => s.id === booking.serviceId) : undefined
  const sources = new Map<string, Source>()
  for (const m of c.messages) for (const s of m.sources ?? []) if (s.kind === "price" || s.kind === "faq" || s.kind === "hours") sources.set(s.id, s)
  return (
    <aside aria-label="Customer details" className="hidden min-h-0 space-y-5 overflow-y-auto border-l border-line p-5 xl:block">
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-ink-600 font-mono text-sm font-bold text-text" aria-hidden="true">{c.customer.initials}</span>
        <div>
          <p className="font-semibold text-text">{c.customer.name}</p>
          <p className="font-mono text-xs text-muted">{c.customer.phone}</p>
        </div>
      </div>
      {c.handoff && (
        <div className="rounded-[8px] border border-amber/30 bg-amber-soft p-4">
          <p className="bt-label text-amber">Hand-off</p>
          <p className="mt-2 text-sm text-text">{c.handoff.summary}</p>
          <p className="mt-2 font-mono text-[0.6875rem] text-muted">{new Date(c.handoff.at).toLocaleString("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}</p>
        </div>
      )}
      <div>
        <p className="bt-label">Booking</p>
        {booking && svc ? (
          <div className="mt-2 rounded-[8px] border border-lime/40 bg-lime-soft p-4">
            <p className="flex items-center gap-2 font-semibold text-text"><CalendarCheck2 className="size-4 text-lime" aria-hidden="true" />{svc.name}</p>
            <p className="mt-1 text-sm text-muted">{dayShort(booking.date)} · {time12(booking.start)} · {app.knowledge.stylists.find((s) => s.id === booking.stylistId)?.name}</p>
            <p className="mt-1 font-mono text-xs text-muted">{booking.ref} · {formatPrice(svc.pricePence, svc.priceFrom)}</p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted">No booking from this chat yet.</p>
        )}
      </div>
      <div>
        <p className="bt-label">Knowledge used</p>
        {sources.size ? <SourceChips sources={[...sources.values()]} /> : <p className="mt-2 text-sm text-muted">None yet.</p>}
      </div>
    </aside>
  )
}

function EmptyThread() {
  return (
    <section className="hidden min-h-0 flex-col items-center justify-center gap-3 bt-grid-bg p-10 text-center lg:flex" aria-label="No conversation selected">
      <p className="text-lg font-semibold text-text">Pick a conversation</p>
      <p className="max-w-sm text-sm text-muted">Amber chats need a person. Messages you send from the phone on the homepage appear here as &ldquo;You (website demo)&rdquo;.</p>
    </section>
  )
}

function InboxSkeleton() {
  return (
    <div className="grid min-h-[calc(100dvh-3.5rem)] flex-1 lg:grid-cols-[22rem_1fr]" aria-busy="true" aria-label="Loading inbox">
      <div className="space-y-3 border-r border-line p-4">
        {Array.from({ length: 7 }, (_, i) => <div key={i} className="h-16 animate-pulse rounded-[8px] bg-white/[0.04]" />)}
      </div>
      <div className="hidden lg:block" />
    </div>
  )
}

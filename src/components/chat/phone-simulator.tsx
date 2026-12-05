"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowUp, RotateCcw, Sparkles } from "lucide-react"
import { actions, askAssistant, getState, useApp } from "@/lib/store"
import { BorderBeam } from "@/components/ui/border-beam"
import { ChatMessage, Typing } from "./message"
import { useReducedMotionSafe as useReducedMotion } from "@/lib/use-reduced-motion"
import type { ChatResponse } from "@/lib/assistant/types"

const SUGGESTIONS = [
  "How much is balayage?",
  "Can I get a cut on Saturday?",
  "Is there parking nearby?",
  "My scalp is itchy after my colour",
]

type Status = { ai: { live: boolean; model?: string } } | null

/**
 * The landing-page hero: a phone the visitor can message as a salon customer.
 * Replies come from /api/chat (Claude with tools when a key is set, otherwise the
 * scripted engine). The chat is saved and appears in the /app inbox.
 */
export function PhoneSimulator() {
  const app = useApp()
  const reduce = useReducedMotion()
  const [text, setText] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>(null)
  const [lastHandoffId, setLastHandoffId] = useState<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch("/api/status").then((r) => r.json()).then(setStatus).catch(() => setStatus({ ai: { live: false } }))
  }, [])

  const conv = app?.conversations.find((c) => c.id === "c-demo")
  const messages = conv?.messages ?? []

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: reduce ? "auto" : "smooth" })
  }, [messages.length, busy, reduce])

  const send = async (raw: string) => {
    const t = raw.trim()
    if (!t || busy || !app) return
    setText("")
    setError(null)
    const c = actions.ensureDemoConversation()
    actions.addCustomerMessage(c.id, t)
    setBusy(true)
    try {
      const latest = getState()
      const current = latest.conversations.find((x) => x.id === c.id) ?? c
      const res: ChatResponse = await askAssistant(current, latest)
      actions.applyAssistant(c.id, res)
      if (res.handoff) setLastHandoffId("pending")
      setNotice(res.notice ?? null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.")
    } finally {
      setBusy(false)
      input.current?.focus({ preventScroll: true })
    }
  }

  const handoffName = app?.knowledge.handoffName ?? "Jo"
  const lastAiWithHandoff = [...messages].reverse().find((m) => m.handoff)?.id

  return (
    <div className="relative mx-auto w-full max-w-[22.5rem]">
      {/* Phone body */}
      <div className="relative rounded-[2.75rem] border border-line-strong bg-ink-900 p-2.5 shadow-[0_40px_120px_-40px_rgb(184_243_91/0.25),0_30px_60px_-30px_rgb(0_0_0/0.9)]">
        {!reduce && <BorderBeam size={120} duration={9} colorFrom="#b8f35b" colorTo="#eef1ec" borderWidth={1.5} />}
        <div className="relative flex h-[36rem] flex-col overflow-hidden rounded-[2.25rem] bg-black bt-grid-bg sm:h-[38rem]">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-line bg-ink-900/95 px-4 pt-5 pb-3">
            <span className="grid size-10 place-items-center rounded-full bg-human font-mono text-xs font-bold text-black" aria-hidden="true">H&amp;V</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-text">Hollis &amp; Vane</p>
              <p className="truncate font-mono text-[0.6875rem] text-muted">Hair salon · Shoreditch</p>
            </div>
            <span
              className={`rounded-[5px] border px-2 py-1 font-mono text-[0.625rem] uppercase ${status?.ai.live ? "border-lime/50 text-lime" : "border-line-strong text-muted"}`}
              title={status?.ai.live ? `Live AI (${status.ai.model})` : "Scripted demo: add an Anthropic key for live AI"}
            >
              {status === null ? "…" : status.ai.live ? "Live AI" : "Demo"}
            </span>
          </div>

          {/* Thread */}
          <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-3.5 py-4" aria-live="polite" aria-label="Conversation with Hollis & Vane" data-testid="sim-thread">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                <Sparkles className="size-6 text-lime" aria-hidden="true" />
                <p className="mt-3 font-semibold text-text">Message the salon</p>
                <p className="mt-1 text-sm text-muted">You&rsquo;re a customer of Hollis &amp; Vane. Ask about prices, book a time, or try a complaint to see the hand-off.</p>
              </div>
            ) : (
              messages.map((m) => (
                <ChatMessage key={m.id} m={m} handoffTo={handoffName} compact animateHandoff={m.id === lastAiWithHandoff && lastHandoffId !== null} />
              ))
            )}
            {busy && <Typing />}
            {conv?.mode === "human" && !busy && (
              <p className="text-center font-mono text-[0.6875rem] text-amber">{handoffName} will reply from the shared inbox. <Link href="/app" className="underline underline-offset-2">Open it</Link></p>
            )}
          </div>

          {/* Suggestions + composer */}
          <div className="border-t border-line bg-ink-900/95 px-3 pt-2.5 pb-4">
            {(error || notice) && (
              <p role="alert" className={`mb-2 rounded-[6px] px-2.5 py-1.5 text-xs ${error ? "bg-red/15 text-red" : "bg-amber-soft text-amber"}`}>{error ?? notice}</p>
            )}
            <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={busy}
                  onClick={() => send(s)}
                  className="min-h-9 shrink-0 rounded-full border border-line-strong bg-white/[0.03] px-3 text-xs font-medium text-text transition-colors hover:border-lime/60 hover:text-lime disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                send(text)
              }}
            >
              <label htmlFor="sim-input" className="sr-only">Message Hollis &amp; Vane</label>
              <input
                id="sim-input"
                ref={input}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message"
                autoComplete="off"
                maxLength={500}
                className="h-11 min-w-0 flex-1 rounded-full border border-line-strong bg-ink-800 px-4 text-[0.9375rem] text-text placeholder:text-muted focus-visible:border-lime focus-visible:outline-none"
              />
              <button
                type="submit"
                disabled={!text.trim() || busy}
                aria-label="Send"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-lime text-black transition-transform active:scale-95 disabled:opacity-40"
              >
                <ArrowUp className="size-5" />
              </button>
            </form>
          </div>
        </div>
      </div>
      {messages.length > 0 && (
        <div className="mt-4 flex items-center justify-center gap-4 text-sm">
          <Link href="/app" className="font-semibold text-lime underline-offset-4 hover:underline">See this chat in the inbox →</Link>
          <button type="button" onClick={() => actions.resetDemoConversation()} className="inline-flex min-h-11 items-center gap-1.5 text-muted hover:text-text">
            <RotateCcw className="size-3.5" aria-hidden="true" /> Start over
          </button>
        </div>
      )}
    </div>
  )
}

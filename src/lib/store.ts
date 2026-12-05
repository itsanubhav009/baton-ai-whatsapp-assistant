"use client"

import { useSyncExternalStore } from "react"
import type { Conversation, EscalationRule, Message } from "@/lib/app-types"
import type { Knowledge, SalonBooking } from "@/lib/salon/types"
import type { ChatResponse } from "@/lib/assistant/types"
import { defaultKnowledge } from "@/lib/salon/data"
import { defaultRules, seedBookings, seedConversations } from "@/lib/seed"
import { addDays, londonNow, toHHMM, toMin, weekday } from "@/lib/salon/time"

/**
 * Demo persistence. Everything lives in this browser (localStorage) and syncs
 * across tabs, so a chat in the landing-page simulator shows up in /app at once.
 */
const KEY = "baton:v1"

export interface AppState {
  conversations: Conversation[]
  bookings: SalonBooking[]
  knowledge: Knowledge
  rules: EscalationRule[]
  seededFor: string
}

let state: AppState | null = null
const listeners = new Set<() => void>()
let channel: BroadcastChannel | null = null

function seed(): AppState {
  const now = londonNow()
  const k = defaultKnowledge
  const bookings = seedBookings(k, now.date, now.minutes)
  // Priya's balayage from the seeded thread: the next Saturday at 9am with Theo.
  let sat = addDays(now.date, 1)
  while (weekday(sat) !== 6) sat = addDays(sat, 1)
  const clash = bookings.filter((b) => b.date === sat && b.stylistId === "theo")
  for (const c of clash) c.status = "cancelled"
  const priya: SalonBooking = {
    id: "seed-priya",
    ref: "HV-7Q2M",
    serviceId: "svc-balayage",
    stylistId: "theo",
    date: sat,
    start: "09:00",
    end: toHHMM(toMin("09:00") + 180),
    customerName: "Priya",
    phone: "07700 900233",
    source: "whatsapp",
    createdBy: "ai",
    status: "confirmed",
    conversationId: "c-priya",
    createdAt: new Date(Date.now() - 40 * 60_000).toISOString(),
  }
  return {
    conversations: seedConversations(Date.now(), k, priya),
    bookings: [...bookings.filter((b) => b.status !== "cancelled"), priya],
    knowledge: k,
    rules: defaultRules,
    seededFor: now.date,
  }
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      // Refresh the sample data every few days so times stay in the future; keep the visitor's own chats.
      if (s.seededFor && Math.abs(Date.parse(londonNow().date) - Date.parse(s.seededFor)) < 3 * 86_400_000) return s
      const fresh = seed()
      return {
        ...fresh,
        knowledge: s.knowledge ?? fresh.knowledge,
        rules: s.rules ?? fresh.rules,
        conversations: [...(s.conversations ?? []).filter((c) => c.demo), ...fresh.conversations],
      }
    }
  } catch {
    /* corrupted or blocked storage: start fresh */
  }
  return seed()
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

const emit = () => listeners.forEach((l) => l())
const ensure = () => (state ??= load())

function commit(next: AppState) {
  state = next
  persist()
  channel?.postMessage("sync")
  emit()
}

function onExternal() {
  state = load()
  emit()
}

function subscribe(l: () => void) {
  listeners.add(l)
  if (listeners.size === 1) {
    window.addEventListener("storage", onExternal)
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel("baton-demo")
      channel.onmessage = onExternal
    }
  }
  return () => {
    listeners.delete(l)
    if (!listeners.size) {
      window.removeEventListener("storage", onExternal)
      channel?.close()
      channel = null
    }
  }
}

/** Current state outside React (event handlers). */
export const getState = () => ensure()

/** Null during server render and hydration: render a skeleton. */
export const useApp = () => useSyncExternalStore(subscribe, ensure, () => null)

const msgId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Math.random()))

const updateConv = (s: AppState, id: string, f: (c: Conversation) => Conversation) => ({
  ...s,
  conversations: s.conversations.map((c) => (c.id === id ? f(c) : c)),
})

export const actions = {
  /** Creates (or returns) the website-simulator conversation. */
  ensureDemoConversation(): Conversation {
    const s = ensure()
    const existing = s.conversations.find((c) => c.id === "c-demo")
    if (existing) return existing
    const conv: Conversation = {
      id: "c-demo",
      customer: { name: "You (website demo)", phone: "Website simulator", initials: "YO" },
      mode: "ai",
      status: "open",
      unread: 0,
      tags: ["Website demo"],
      messages: [],
      demo: true,
    }
    commit({ ...s, conversations: [conv, ...s.conversations] })
    return conv
  },
  resetDemoConversation() {
    const s = ensure()
    commit({ ...s, conversations: s.conversations.filter((c) => c.id !== "c-demo") })
  },
  addCustomerMessage(convId: string, text: string) {
    const s = ensure()
    const msg: Message = { id: msgId(), role: "customer", text, at: new Date().toISOString() }
    commit(updateConv(s, convId, (c) => ({ ...c, messages: [...c.messages, msg], unread: c.unread + 1, status: c.status === "resolved" ? "open" : c.status })))
  },
  /** Applies an assistant response: message, booking, hand-off. */
  applyAssistant(convId: string, res: ChatResponse) {
    const s = ensure()
    const msg: Message = {
      id: msgId(),
      role: "ai",
      text: res.reply,
      at: new Date().toISOString(),
      sources: res.sources,
      handoff: res.handoff,
      bookingRef: res.booking?.ref,
    }
    let next = updateConv(s, convId, (c) => ({
      ...c,
      messages: [...c.messages, msg],
      state: res.state,
      mode: res.handoff ? "human" : c.mode,
      status: res.handoff ? "needs-human" : res.booking ? "resolved" : c.status,
      handoff: res.handoff ? { ...res.handoff, at: msg.at } : c.handoff,
      tags: res.booking && !c.tags.includes("Booked") ? [...c.tags, "Booked"] : c.tags,
    }))
    if (res.booking) next = { ...next, bookings: [...next.bookings, { ...res.booking, conversationId: convId, source: convId === "c-demo" ? "website" : "whatsapp" }] }
    commit(next)
  },
  addHumanMessage(convId: string, text: string, author: string) {
    const s = ensure()
    const msg: Message = { id: msgId(), role: "human", text, at: new Date().toISOString(), author }
    commit(updateConv(s, convId, (c) => ({ ...c, messages: [...c.messages, msg], mode: "human", status: "open", unread: 0 })))
  },
  setMode(convId: string, mode: "ai" | "human") {
    const s = ensure()
    const sys: Message = { id: msgId(), role: "system", text: mode === "human" ? "A person took over this chat" : "Baton is back on this chat", at: new Date().toISOString() }
    commit(updateConv(s, convId, (c) => ({ ...c, mode, messages: [...c.messages, sys], status: mode === "ai" && c.status === "needs-human" ? "open" : c.status })))
  },
  markRead(convId: string) {
    const s = ensure()
    if (!s.conversations.find((c) => c.id === convId)?.unread) return
    commit(updateConv(s, convId, (c) => ({ ...c, unread: 0 })))
  },
  resolve(convId: string) {
    commit(updateConv(ensure(), convId, (c) => ({ ...c, status: "resolved", unread: 0 })))
  },
  setKnowledge(knowledge: Knowledge) {
    commit({ ...ensure(), knowledge })
  },
  setRules(rules: EscalationRule[]) {
    commit({ ...ensure(), rules })
  },
  cancelBooking(id: string) {
    const s = ensure()
    commit({ ...s, bookings: s.bookings.map((b) => (b.id === id ? { ...b, status: "cancelled" } : b)) })
  },
  resetAll() {
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* ignore */
    }
    state = seed()
    persist()
    channel?.postMessage("sync")
    emit()
  },
}

/** Sends the conversation to /api/chat. Returns the parsed response or throws. */
export async function askAssistant(conv: Conversation, s: AppState): Promise<ChatResponse> {
  const turns = conv.messages
    .filter((m) => m.role === "customer" || m.role === "ai" || m.role === "human")
    .map((m) => ({ role: m.role === "customer" ? ("user" as const) : ("assistant" as const), text: m.text }))
  const today = londonNow().date
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: turns.slice(-30),
      knowledge: s.knowledge,
      bookings: s.bookings.filter((b) => b.date >= today && b.status !== "cancelled").slice(0, 400),
      state: conv.state ?? {},
      conversationId: conv.id,
    }),
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({})))?.error ?? `Request failed (${res.status})`)
  return res.json()
}

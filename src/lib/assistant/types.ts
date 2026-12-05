import type { Knowledge, SalonBooking, SlotOffer } from "@/lib/salon/types"

export type SourceKind = "price" | "faq" | "hours" | "slots" | "booking" | "handoff"
export interface Source {
  id: string
  kind: SourceKind
  label: string
}

export type HandoffReason = "complaint" | "medical_or_allergy" | "refund_or_payment" | "unsure" | "customer_request" | "other"

export interface Handoff {
  reason: HandoffReason
  summary: string
}

/** What the scripted engine remembers between turns (AI mode doesn't need it). */
export interface ScriptState {
  pendingServiceId?: string
  offered?: SlotOffer[]
  chosen?: SlotOffer
  customerName?: string
  unknownCount?: number
}

export interface ChatTurn {
  role: "user" | "assistant"
  text: string
}

export interface ChatRequest {
  messages: ChatTurn[]
  knowledge?: Knowledge
  bookings?: SalonBooking[]
  state?: ScriptState
  conversationId?: string
}

export interface ChatResponse {
  reply: string
  sources: Source[]
  booking?: SalonBooking
  handoff?: Handoff
  offered?: SlotOffer[]
  state?: ScriptState
  mode: "ai" | "scripted"
  notice?: string
  remaining?: number
}

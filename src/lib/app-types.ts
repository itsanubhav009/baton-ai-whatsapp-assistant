import type { Source, Handoff, ScriptState } from "@/lib/assistant/types"

export type MessageRole = "customer" | "ai" | "human" | "system"

export interface Message {
  id: string
  role: MessageRole
  text: string
  at: string // ISO
  sources?: Source[]
  handoff?: Handoff
  bookingRef?: string
  author?: string
}

export interface Conversation {
  id: string
  customer: { name: string; phone: string; initials: string; language?: string }
  mode: "ai" | "human"
  status: "open" | "needs-human" | "resolved"
  handoff?: Handoff & { at: string }
  unread: number
  tags: string[]
  messages: Message[]
  state?: ScriptState
  demo?: boolean
}

export type TriggerType = "keywords" | "medical" | "unsure" | "after-hours" | "repeat-customer-upset" | "no-reply"

export interface EscalationRule {
  id: string
  name: string
  enabled: boolean
  trigger: TriggerType
  keywords?: string[]
  minutes?: number
  action: "handoff" | "notify" | "handoff-and-notify"
  notify: { channel: "whatsapp" | "email" | "sms"; to: string }
}

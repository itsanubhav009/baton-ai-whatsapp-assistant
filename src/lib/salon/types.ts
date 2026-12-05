export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface Service {
  id: string // "svc-..." — also the citation id
  name: string
  category: "Cuts" | "Colour" | "Styling" | "Treatments"
  durationMin: number
  pricePence: number
  priceFrom: boolean
  stylistIds: string[]
  note?: string
}

export interface Stylist {
  id: string
  name: string
  initials: string
  role: string
  days: Weekday[]
}

export interface FaqItem {
  id: string // "faq-..."
  q: string
  a: string
}

export interface DayHours {
  open: boolean
  start: string
  end: string
}

export type Tone = "warm" | "professional" | "playful"

export interface Knowledge {
  businessName: string
  area: string
  phoneDisplay: string
  services: Service[]
  stylists: Stylist[]
  faq: FaqItem[]
  hours: Record<Weekday, DayHours>
  tone: Tone
  emoji: boolean
  signOff: string
  languages: string[]
  handoffName: string
}

export interface SalonBooking {
  id: string
  ref: string
  serviceId: string
  stylistId: string
  date: string // YYYY-MM-DD (London)
  start: string // HH:mm
  end: string
  customerName: string
  phone: string
  source: "whatsapp" | "website" | "phone"
  createdBy: "ai" | "human"
  status: "confirmed" | "cancelled" | "completed"
  conversationId?: string
  createdAt: string
}

export interface SlotOffer {
  date: string
  start: string
  end: string
  stylistId: string
}

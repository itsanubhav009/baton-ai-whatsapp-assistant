import type { Knowledge } from "./types"

/**
 * Sample business used across the demo. Hollis & Vane is fictional; phone
 * numbers use Ofcom's reserved drama range.
 */
export const defaultKnowledge: Knowledge = {
  businessName: "Hollis & Vane",
  area: "Shoreditch, London",
  phoneDisplay: "020 7946 0731",
  handoffName: "Jo",
  tone: "warm",
  emoji: false,
  signOff: "Hollis & Vane",
  languages: ["English", "Spanish", "Polish"],
  stylists: [
    { id: "maya", name: "Maya", initials: "MA", role: "Senior stylist", days: [2, 3, 4, 5, 6] },
    { id: "theo", name: "Theo", initials: "TH", role: "Colourist", days: [2, 3, 5, 6, 0] },
    { id: "ines", name: "Ines", initials: "IN", role: "Stylist", days: [3, 4, 5, 6, 0] },
  ],
  services: [
    { id: "svc-cut-finish", name: "Cut & finish", category: "Cuts", durationMin: 60, pricePence: 6800, priceFrom: false, stylistIds: ["maya", "ines"] },
    { id: "svc-mens-cut", name: "Men's cut", category: "Cuts", durationMin: 30, pricePence: 3800, priceFrom: false, stylistIds: ["maya", "ines"] },
    { id: "svc-kids-cut", name: "Kids' cut (under 12)", category: "Cuts", durationMin: 30, pricePence: 2200, priceFrom: false, stylistIds: ["ines"] },
    { id: "svc-blow-dry", name: "Blow-dry", category: "Styling", durationMin: 40, pricePence: 3500, priceFrom: false, stylistIds: ["maya", "ines"] },
    { id: "svc-balayage", name: "Balayage", category: "Colour", durationMin: 180, pricePence: 18500, priceFrom: true, stylistIds: ["theo"], note: "Includes toner and finish. Needs a patch test 48 hours before." },
    { id: "svc-full-colour", name: "Full head colour", category: "Colour", durationMin: 120, pricePence: 9500, priceFrom: true, stylistIds: ["theo", "maya"], note: "Needs a patch test 48 hours before." },
    { id: "svc-root-touch", name: "Root touch-up", category: "Colour", durationMin: 75, pricePence: 7000, priceFrom: false, stylistIds: ["theo", "maya"], note: "Needs a patch test 48 hours before." },
    { id: "svc-gloss", name: "Gloss / toner", category: "Colour", durationMin: 30, pricePence: 4000, priceFrom: false, stylistIds: ["theo"] },
    { id: "svc-bond-treatment", name: "Bond repair treatment", category: "Treatments", durationMin: 20, pricePence: 3500, priceFrom: false, stylistIds: ["maya", "theo", "ines"] },
    { id: "svc-bridal-trial", name: "Bridal hair trial", category: "Styling", durationMin: 90, pricePence: 12000, priceFrom: false, stylistIds: ["maya"] },
  ],
  hours: {
    0: { open: true, start: "10:00", end: "16:00" },
    1: { open: false, start: "09:00", end: "18:00" },
    2: { open: true, start: "09:00", end: "19:00" },
    3: { open: true, start: "09:00", end: "19:00" },
    4: { open: true, start: "10:00", end: "20:00" },
    5: { open: true, start: "09:00", end: "19:00" },
    6: { open: true, start: "09:00", end: "17:00" },
  },
  faq: [
    { id: "faq-patch-test", q: "Do I need a patch test?", a: "Yes, for any colour service. Pop in any time we're open at least 48 hours before; it takes five minutes and it's free." },
    { id: "faq-deposit", q: "Do you take a deposit?", a: "Colour appointments over £90 need a £30 deposit, taken off the final bill. Cuts and blow-dries don't need one." },
    { id: "faq-cancellation", q: "What's your cancellation policy?", a: "Free changes up to 24 hours before. Inside 24 hours we keep the deposit, or charge 50% for appointments without one." },
    { id: "faq-late", q: "What if I'm running late?", a: "Message us. Up to 15 minutes late we'll do our best to fit the full service in; after that we may need to shorten it or move you." },
    { id: "faq-parking", q: "Is there parking?", a: "No private parking. There's pay-and-display on the next street, and Shoreditch High Street station is a four-minute walk." },
    { id: "faq-payment", q: "How can I pay?", a: "Card, phone or cash, paid at the end of your visit. Gift cards too." },
    { id: "faq-gift-cards", q: "Do you sell gift cards?", a: "Yes, any amount from £25. Buy them in the salon or ask us here and we'll send a payment link." },
    { id: "faq-accessibility", q: "Is the salon accessible?", a: "Step-free entrance and an accessible toilet. Tell us if you'd like a chair at the basin." },
    { id: "faq-products", q: "Which products do you use?", a: "Vegan, cruelty-free colour and care ranges. Ask your stylist which suits your hair." },
  ],
}

export const formatPrice = (pence: number, from = false) => {
  const s = (pence / 100).toLocaleString("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 })
  return from ? `from ${s}` : s
}

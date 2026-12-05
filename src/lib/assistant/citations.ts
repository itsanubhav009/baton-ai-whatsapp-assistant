import type { Knowledge } from "@/lib/salon/types"
import { formatPrice } from "@/lib/salon/data"
import type { Source } from "./types"

/** Turn [[id]] markers into source chips and clean the text. */
export function extractCitations(text: string, k: Knowledge): { text: string; sources: Source[] } {
  const ids = new Set<string>()
  for (const m of text.matchAll(/\[\[([a-z0-9-]+)\]\]/gi)) ids.add(m[1].toLowerCase())
  const clean = text
    .replace(/\s*\[\[[a-z0-9-]+\]\]/gi, "")
    .replace(/[ \t]+([.,!?;:])/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
  return { text: clean, sources: [...ids].map((id) => sourceFor(id, k)).filter((s): s is Source => Boolean(s)) }
}

export function sourceFor(id: string, k: Knowledge): Source | null {
  if (id === "hours") return { id, kind: "hours", label: "Opening hours" }
  const svc = k.services.find((s) => s.id === id)
  if (svc) return { id, kind: "price", label: `${svc.name} · ${formatPrice(svc.pricePence, svc.priceFrom)}` }
  const faq = k.faq.find((f) => f.id === id)
  if (faq) return { id, kind: "faq", label: `FAQ · ${faq.q.replace(/\?$/, "")}` }
  return null
}

export function mergeSources(...lists: Source[][]) {
  const seen = new Map<string, Source>()
  for (const l of lists) for (const s of l) if (!seen.has(s.id)) seen.set(s.id, s)
  return [...seen.values()]
}

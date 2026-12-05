import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://baton-ai-whatsapp-assistant.vercel.app"
  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
    ...["/app", "/app/knowledge", "/app/bookings", "/app/escalation", "/app/analytics"].map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ]
}

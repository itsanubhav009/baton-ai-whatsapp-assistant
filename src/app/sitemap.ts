import type { MetadataRoute } from "next"

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://baton-ai-whatsapp-assistant.vercel.app"
  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/app`, changeFrequency: "monthly", priority: 0.6 },
  ]
}

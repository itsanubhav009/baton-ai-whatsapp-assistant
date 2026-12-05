import type { Metadata } from "next"
import { PageHead } from "@/components/app/page-head"
import { Analytics } from "@/components/app/analytics"

export const metadata: Metadata = { title: "Analytics", alternates: { canonical: "/app/analytics" } }

export default function AnalyticsPage() {
  return (
    <>
      <PageHead title="Analytics" lead="How conversations, bookings and hand-offs trend over time. This demo shows sample data." />
      <Analytics />
    </>
  )
}

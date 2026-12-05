import type { Metadata } from "next"
import { Suspense } from "react"
import { Inbox } from "@/components/app/inbox"

export const metadata: Metadata = { title: "Inbox", alternates: { canonical: "/app" } }

export default function InboxPage() {
  return (
    <>
      <p className="border-b border-line px-4 py-2.5 text-sm text-muted lg:hidden">
        Every WhatsApp chat in one place. Amber chats need a person; lime ones Baton is handling.
      </p>
      <Suspense fallback={<div className="min-h-[calc(100dvh-3.5rem)] flex-1" aria-busy="true" />}>
        <Inbox />
      </Suspense>
    </>
  )
}

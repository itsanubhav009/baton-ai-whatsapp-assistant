import type { Metadata } from "next"
import Link from "next/link"
import { ExternalLink } from "lucide-react"
import { Logo } from "@/components/site/logo"
import { SideNav, BottomNav } from "@/components/app/app-nav"
import { StatusPill } from "@/components/app/status-pill"
import { ResetDemo } from "@/components/app/reset-demo"

export const metadata: Metadata = {
  title: { default: "Inbox", template: "%s · Baton app" },
  description: "Baton's shared inbox, knowledge base, bookings, escalation rules and analytics, running on a sample salon.",
}

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh bg-black">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-ink-900 p-3 lg:flex">
        <Link href="/" className="flex min-h-11 items-center rounded-[6px] px-2" aria-label="Baton home">
          <Logo />
        </Link>
        <div className="mt-3 rounded-[8px] border border-line bg-white/[0.02] px-3 py-2.5">
          <p className="bt-label">Workspace</p>
          <p className="mt-1 text-sm font-semibold text-text">Hollis &amp; Vane</p>
          <p className="text-xs text-muted">Sample salon · Shoreditch</p>
        </div>
        <div className="mt-5"><SideNav /></div>
        <div className="mt-auto space-y-2 border-t border-line pt-3">
          <ResetDemo />
          <p className="px-1 text-[0.6875rem] leading-relaxed text-muted">Demo data lives in this browser. Baton is a Boolean Works product · <a className="text-text underline-offset-2 hover:underline" href="https://booleanworks.com">booleanworks.com</a></p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-black px-4 lg:px-6">
          <Link href="/" className="lg:hidden" aria-label="Baton home"><Logo /></Link>
          <span className="hidden lg:block"><StatusPill /></span>
          <div className="flex items-center gap-2">
            <span className="lg:hidden"><StatusPill /></span>
            <Link href="/" className="hidden min-h-11 items-center gap-1.5 rounded-[6px] px-3 text-sm text-muted hover:text-text sm:inline-flex">
              Website <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </header>
        <main id="main" className="flex min-h-[calc(100dvh-3.5rem)] flex-1 flex-col">{children}</main>
        <footer className="border-t border-line px-4 py-4 text-[0.75rem] text-muted lg:px-6">
          Baton is a Boolean Works product · booleanworks.com · Hollis &amp; Vane is a sample business; details are sample content.
        </footer>
        <BottomNav />
      </div>
    </div>
  )
}

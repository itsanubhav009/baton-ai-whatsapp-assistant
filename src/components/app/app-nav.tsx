"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BarChart3, BookOpenText, CalendarCheck2, Inbox, Siren } from "lucide-react"
import { useApp } from "@/lib/store"
import { cn } from "@/lib/utils"

export const appLinks = [
  { href: "/app", label: "Inbox", icon: Inbox },
  { href: "/app/knowledge", label: "Knowledge", icon: BookOpenText },
  { href: "/app/bookings", label: "Bookings", icon: CalendarCheck2 },
  { href: "/app/escalation", label: "Escalation", icon: Siren },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
] as const

function useActive() {
  const path = usePathname()
  return (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href))
}

export function SideNav() {
  const active = useActive()
  const app = useApp()
  const needs = app?.conversations.filter((c) => c.status === "needs-human").length ?? 0
  return (
    <nav aria-label="App" className="flex flex-col gap-1">
      {appLinks.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={active(l.href) ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-[6px] px-3 text-sm font-medium transition-colors",
            active(l.href) ? "bg-white/[0.07] text-text shadow-[inset_2px_0_0_var(--bt-lime)]" : "text-muted hover:bg-white/[0.04] hover:text-text",
          )}
        >
          <l.icon className="size-[1.125rem]" aria-hidden="true" />
          <span className="flex-1">{l.label}</span>
          {l.href === "/app" && needs > 0 && (
            <span className="rounded-[4px] bg-amber px-1.5 py-0.5 font-mono text-[0.625rem] font-bold text-black" aria-label={`${needs} need a person`}>{needs}</span>
          )}
        </Link>
      ))}
    </nav>
  )
}

export function BottomNav() {
  const active = useActive()
  return (
    <nav aria-label="App" className="sticky bottom-0 z-40 border-t border-line bg-ink-900 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid grid-cols-5">
        {appLinks.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active(l.href) ? "page" : undefined}
              className={cn("flex min-h-14 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium", active(l.href) ? "text-lime" : "text-muted")}
            >
              <l.icon className="size-5" aria-hidden="true" />
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

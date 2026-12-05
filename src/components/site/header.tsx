import Link from "next/link"
import { Logo } from "./logo"

const links = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#integrations", label: "Integrations" },
  { href: "#faq", label: "FAQ" },
]

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-black">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-lime focus:px-4 focus:py-3 focus:text-black">
        Skip to content
      </a>
      <div className="bt-container flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="Baton home" className="rounded-md">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="rounded-md px-3 py-2.5 text-sm text-muted transition-colors hover:text-text">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/app" className="hidden min-h-11 items-center rounded-[6px] px-3 text-sm font-semibold text-text hover:bg-white/5 sm:inline-flex">
            Open the app
          </Link>
          <a href="https://booleanworks.com" className="inline-flex min-h-11 items-center rounded-[6px] bg-lime px-4 text-sm font-semibold text-black transition-colors hover:bg-lime-600">
            Get Baton
          </a>
        </div>
      </div>
    </header>
  )
}

import Link from "next/link"
import { Logo } from "./logo"

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="bt-container grid gap-8 py-12 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted">An AI assistant for your business WhatsApp. Answers from your own information, books real appointments, and knows when to get a person.</p>
        </div>
        <div>
          <p className="bt-label">Product</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-muted hover:text-text" href="/app">Shared inbox</Link></li>
            <li><Link className="text-muted hover:text-text" href="/app/knowledge">Knowledge base</Link></li>
            <li><Link className="text-muted hover:text-text" href="/app/escalation">Escalation rules</Link></li>
            <li><Link className="text-muted hover:text-text" href="/app/analytics">Analytics</Link></li>
          </ul>
        </div>
        <div>
          <p className="bt-label">Get it</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a className="text-muted hover:text-text" href="https://booleanworks.com">booleanworks.com</a></li>
            <li><a className="text-muted hover:text-text" href="https://github.com/itsanubhav009/baton-ai-whatsapp-assistant">Source on GitHub</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="bt-container flex flex-col gap-1.5 py-6 text-[0.8125rem] text-muted md:flex-row md:justify-between">
          <p>Baton is a Boolean Works product · <a href="https://booleanworks.com" className="font-semibold text-text hover:text-lime">booleanworks.com</a></p>
          <p>Hollis &amp; Vane is a sample business. Its details are sample content.</p>
        </div>
      </div>
    </footer>
  )
}

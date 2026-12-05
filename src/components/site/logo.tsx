import { cn } from "@/lib/utils"

export function BatonMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      <rect width="32" height="32" rx="7" fill="var(--bt-ink-700)" />
      <rect x="5" y="13" width="22" height="6" rx="3" transform="rotate(-35 16 16)" fill="var(--bt-lime)" />
      <circle cx="23.5" cy="9.5" r="3" fill="var(--bt-text)" />
    </svg>
  )
}

export function Logo({ className, suffix }: { className?: string; suffix?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BatonMark />
      <span className="text-[1.125rem] font-semibold tracking-[-0.03em] text-text">baton</span>
      {suffix && <span className="bt-label border-l border-line-strong pl-2.5">{suffix}</span>}
    </span>
  )
}

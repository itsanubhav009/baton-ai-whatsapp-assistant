import { CalendarCheck2, CalendarClock, CircleHelp, Clock3, Tag, UserRound } from "lucide-react"
import type { Source } from "@/lib/assistant/types"
import { cn } from "@/lib/utils"

const icons = { price: Tag, faq: CircleHelp, hours: Clock3, slots: CalendarClock, booking: CalendarCheck2, handoff: UserRound }

/** Signature detail: every AI reply shows exactly which knowledge it used. */
export function SourceChips({ sources, className }: { sources: Source[]; className?: string }) {
  if (!sources.length) return null
  return (
    <ul className={cn("mt-2 flex flex-wrap gap-1.5", className)} aria-label="Sources used for this reply">
      {sources.map((s) => {
        const Icon = icons[s.kind]
        return (
          <li
            key={s.id}
            data-testid="source-chip"
            className={cn(
              "inline-flex max-w-full items-center gap-1.5 rounded-[5px] border px-2 py-1 font-mono text-[0.6875rem] leading-none",
              s.kind === "handoff"
                ? "border-amber/40 bg-amber-soft text-amber"
                : s.kind === "booking"
                  ? "border-lime/50 bg-lime text-black"
                  : "border-line-strong bg-white/[0.04] text-muted",
            )}
          >
            <Icon className="size-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{s.label}</span>
          </li>
        )
      })}
    </ul>
  )
}

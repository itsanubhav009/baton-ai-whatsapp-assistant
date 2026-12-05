import type { Message } from "@/lib/app-types"
import { cn } from "@/lib/utils"
import { SourceChips } from "./source-chips"
import { HandoffMoment } from "./handoff-moment"

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" })

/**
 * Our own chat design (not a messaging-app clone): customer on the left in
 * graphite, Baton on the right with a lime edge and source chips, people on the
 * right in warm off-white.
 */
export function ChatMessage({
  m,
  handoffTo,
  animateHandoff = false,
  compact = false,
}: {
  m: Message
  handoffTo: string
  animateHandoff?: boolean
  compact?: boolean
}) {
  if (m.role === "system") {
    return <p className="my-2 text-center font-mono text-[0.6875rem] text-muted">{m.text} · {timeOf(m.at)}</p>
  }
  const mine = m.role !== "customer"
  return (
    <>
      <div className={cn("flex w-full", mine ? "justify-end" : "justify-start")} data-role={m.role}>
        <div className={cn("min-w-0", compact ? "max-w-[86%]" : "max-w-[80%]")}>
          {mine && (
            <p className={cn("mb-1 flex items-center justify-end gap-1.5 font-mono text-[0.625rem] tracking-[0.06em] uppercase", m.role === "ai" ? "text-lime" : "text-human")}>
              {m.role === "ai" ? "Baton · AI" : `${m.author ?? "Team"} · person`}
            </p>
          )}
          <div
            className={cn(
              "rounded-[12px] px-3.5 py-2.5 text-[0.9375rem] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]",
              m.role === "customer" && "rounded-tl-[3px] border border-line bg-ink-700 text-text",
              m.role === "ai" && "rounded-tr-[3px] border border-lime/30 bg-[linear-gradient(180deg,rgb(184_243_91/0.09),rgb(184_243_91/0.03))] text-text",
              m.role === "human" && "rounded-tr-[3px] bg-human text-black",
            )}
          >
            {m.text}
            <span className={cn("ml-2 inline-block translate-y-0.5 font-mono text-[0.625rem]", m.role === "human" ? "text-black/70" : "text-muted")}>{timeOf(m.at)}</span>
          </div>
          {m.role === "ai" && m.sources && <SourceChips sources={m.sources.filter((s) => s.kind !== "handoff")} className="justify-end" />}
        </div>
      </div>
      {m.handoff && <HandoffMoment handoff={m.handoff} to={handoffTo} animate={animateHandoff} />}
    </>
  )
}

export function Typing() {
  return (
    <div className="flex justify-end" aria-live="polite">
      <span className="sr-only">Baton is typing</span>
      <div className="flex items-center gap-1 rounded-[12px] rounded-tr-[3px] border border-lime/30 bg-lime/[0.05] px-3.5 py-3" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-1.5 animate-blink rounded-full bg-lime" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  )
}

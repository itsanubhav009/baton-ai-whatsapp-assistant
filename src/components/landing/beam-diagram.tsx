"use client"

import { useRef } from "react"
import { CalendarDays, Globe, Inbox, MessageCircle, NotebookTabs } from "lucide-react"
import { useReducedMotionSafe as useReducedMotion } from "@/lib/use-reduced-motion"
import { AnimatedBeam } from "@/components/ui/animated-beam"
import { BatonMark } from "@/components/site/logo"
import { cn } from "@/lib/utils"

function Node({ label, children, nodeRef, className }: { label: string; children: React.ReactNode; nodeRef: React.RefObject<HTMLDivElement | null>; className?: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={nodeRef} className={cn("relative z-10 grid size-14 place-items-center rounded-[12px] border border-line-strong bg-ink-800 text-text shadow-bt", className)}>
        {children}
      </div>
      <span className="font-mono text-[0.6875rem] text-muted">{label}</span>
    </div>
  )
}

/** Where Baton sits: customer channels in, your knowledge and tools out. */
export function BeamDiagram() {
  const reduce = useReducedMotion()
  const container = useRef<HTMLDivElement>(null)
  const wa = useRef<HTMLDivElement>(null)
  const web = useRef<HTMLDivElement>(null)
  const core = useRef<HTMLDivElement>(null)
  const kb = useRef<HTMLDivElement>(null)
  const cal = useRef<HTMLDivElement>(null)
  const inbox = useRef<HTMLDivElement>(null)
  const beam = { gradientStartColor: "#b8f35b", gradientStopColor: "#eef1ec", pathColor: "#ffffff", pathOpacity: 0.12, duration: 4 }
  return (
    <div ref={container} className="relative mx-auto flex w-full max-w-3xl items-center justify-between gap-4 py-6" role="img" aria-label="Customers on WhatsApp and website chat reach Baton, which uses your price list and FAQ, your calendar and your team inbox">
      <div className="flex flex-col gap-10">
        <Node label="WhatsApp" nodeRef={wa}><MessageCircle className="size-6" aria-hidden="true" /></Node>
        <Node label="Website chat" nodeRef={web}><Globe className="size-6" aria-hidden="true" /></Node>
      </div>
      <div ref={core} className="relative z-10 grid size-20 place-items-center rounded-[16px] border border-lime/50 bg-ink-800 shadow-lime">
        <BatonMark className="size-11" />
      </div>
      <div className="flex flex-col gap-6">
        <Node label="Prices & FAQ" nodeRef={kb}><NotebookTabs className="size-6" aria-hidden="true" /></Node>
        <Node label="Calendar" nodeRef={cal}><CalendarDays className="size-6" aria-hidden="true" /></Node>
        <Node label="Team inbox" nodeRef={inbox}><Inbox className="size-6" aria-hidden="true" /></Node>
      </div>
      {!reduce && (
        <>
          <AnimatedBeam containerRef={container} fromRef={wa} toRef={core} curvature={-30} {...beam} />
          <AnimatedBeam containerRef={container} fromRef={web} toRef={core} curvature={30} {...beam} delay={0.6} />
          <AnimatedBeam containerRef={container} fromRef={core} toRef={kb} curvature={-30} {...beam} delay={1.2} />
          <AnimatedBeam containerRef={container} fromRef={core} toRef={cal} {...beam} delay={1.6} />
          <AnimatedBeam containerRef={container} fromRef={core} toRef={inbox} curvature={30} {...beam} delay={2} />
        </>
      )}
    </div>
  )
}

"use client"

import { motion } from "motion/react"
import { useReducedMotionSafe as useReducedMotion } from "@/lib/use-reduced-motion"
import type { Handoff } from "@/lib/assistant/types"

const reasons: Record<Handoff["reason"], string> = {
  complaint: "Complaint",
  medical_or_allergy: "Reaction or medical",
  refund_or_payment: "Refund or payment",
  unsure: "Baton wasn't sure",
  customer_request: "Asked for a person",
  other: "Needs a person",
}

/**
 * The hand-off moment: the lime baton travels from the AI to the person who
 * takes over, then the row settles into a status line.
 */
export function HandoffMoment({ handoff, to, animate = true }: { handoff: Handoff; to: string; animate?: boolean }) {
  const reduce = useReducedMotion() || !animate
  return (
    <div role="status" className="mx-auto my-3 w-full max-w-sm" data-testid="handoff-moment">
      <div className="relative flex items-center gap-3 rounded-[8px] border border-amber/35 bg-amber-soft px-3 py-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink-700 font-mono text-[0.625rem] font-bold text-lime" aria-hidden="true">
          AI
        </span>
        <div className="relative h-7 flex-1" aria-hidden="true">
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[repeating-linear-gradient(90deg,var(--bt-amber)_0_4px,transparent_4px_8px)] opacity-50" />
          <motion.div
            className="absolute top-1/2 h-2 w-8 -translate-y-1/2 rounded-full bg-lime shadow-[0_0_14px_rgb(184_243_91/0.8)]"
            initial={reduce ? { left: "calc(100% - 2rem)", rotate: 0 } : { left: "0%", rotate: -25 }}
            animate={{ left: "calc(100% - 2rem)", rotate: 0 }}
            transition={{ duration: reduce ? 0 : 1.1, ease: [0.65, 0, 0.35, 1] }}
          />
        </div>
        <motion.span
          className="grid size-7 shrink-0 place-items-center rounded-full bg-human font-mono text-[0.625rem] font-bold text-black"
          initial={reduce ? false : { scale: 0.6, opacity: 0.4 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: reduce ? 0 : 0.95, type: "spring", stiffness: 420, damping: 14 }}
          aria-hidden="true"
        >
          {to.slice(0, 2).toUpperCase()}
        </motion.span>
      </div>
      <motion.p
        className="mt-1.5 text-center font-mono text-[0.6875rem] text-amber"
        initial={reduce ? false : { opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduce ? 0 : 1.05 }}
      >
        Handed to {to} · {reasons[handoff.reason]}
      </motion.p>
    </div>
  )
}

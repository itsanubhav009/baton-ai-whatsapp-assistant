"use client"

import { useEffect, useState } from "react"

type Status = { ai: { live: boolean; model?: string; dailyLimit?: number }; whatsapp: boolean; calendar: string | null; sharedLimits: boolean }

export function useStatus() {
  const [s, setS] = useState<Status | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    fetch("/api/status").then((r) => (r.ok ? r.json() : Promise.reject())).then(setS).catch(() => setError(true))
  }, [])
  return { status: s, error }
}

export function StatusPill() {
  const { status } = useStatus()
  return (
    <span className={`inline-flex min-h-8 w-[12.75rem] items-center gap-2 overflow-hidden rounded-[6px] border px-2.5 font-mono text-[0.6875rem] whitespace-nowrap ${status?.ai.live ? "border-lime/40 text-lime" : "border-line-strong text-muted"}`}>
      <span className={`size-1.5 rounded-full ${status?.ai.live ? "bg-lime" : "bg-muted"}`} aria-hidden="true" />
      {status === null ? "Checking AI…" : status.ai.live ? `Live AI · ${status.ai.model}` : "Scripted demo mode"}
    </span>
  )
}

"use client"

import { RotateCcw } from "lucide-react"
import { toast } from "@heroui/react"
import { actions } from "@/lib/store"

export function ResetDemo() {
  return (
    <button
      type="button"
      onClick={() => {
        actions.resetAll()
        toast.success("Demo reset", { description: "Sample chats, bookings and settings restored." })
      }}
      className="flex min-h-11 w-full items-center gap-2 rounded-[6px] px-3 text-sm text-muted hover:bg-white/[0.04] hover:text-text"
    >
      <RotateCcw className="size-4" aria-hidden="true" /> Reset demo data
    </button>
  )
}

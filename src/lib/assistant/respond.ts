import "server-only"
import type { Knowledge, SalonBooking } from "@/lib/salon/types"
import { londonNow } from "@/lib/salon/time"
import type { ChatResponse, ChatTurn, ScriptState } from "./types"
import type { ToolContext } from "./tools"
import { aiEnabled, aiReply, describeAiError } from "./ai"
import { scriptedReply } from "./scripted"
import { pushBooking } from "@/lib/server/calendar"

/** Shared by the website simulator and the WhatsApp webhook. */
export async function respond(opts: {
  turns: ChatTurn[]
  knowledge: Knowledge
  bookings: SalonBooking[]
  state?: ScriptState
  conversationId?: string
  allowAi: boolean
}): Promise<ChatResponse> {
  const fresh = (): ToolContext => ({
    knowledge: opts.knowledge,
    bookings: opts.bookings,
    now: londonNow(),
    sources: [],
    offered: [],
    conversationId: opts.conversationId,
  })
  let res: ChatResponse
  if (aiEnabled() && opts.allowAi) {
    try {
      res = await aiReply(opts.turns, fresh())
    } catch (e) {
      console.error("[baton] AI reply failed, using scripted reply:", e instanceof Error ? e.message : e)
      res = { ...scriptedReply(opts.turns, fresh(), opts.state), notice: describeAiError(e) }
    }
  } else {
    res = scriptedReply(opts.turns, fresh(), opts.state)
  }
  // Mirror new bookings into the real calendar when the adapter is on.
  if (res.booking) await pushBooking(res.booking)
  return res
}

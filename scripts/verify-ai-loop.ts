/**
 * Verifies the Claude tool loop without an API key: the SDK is given a fake
 * fetch that plays back a realistic tool-use conversation.
 *   pnpm test:ai
 */
import assert from "node:assert/strict"
import Anthropic from "@anthropic-ai/sdk"
import { aiReply } from "../src/lib/assistant/ai"
import { defaultKnowledge } from "../src/lib/salon/data"
import type { ToolContext } from "../src/lib/assistant/tools"

const requests: Record<string, unknown>[] = []
const now = { date: "2026-12-08", minutes: 9 * 60 } // a Tuesday, 9am

const msg = (content: unknown[], stop_reason: string) => ({
  id: `msg_${requests.length}`,
  type: "message",
  role: "assistant",
  model: "claude-haiku-5-5",
  content,
  stop_reason,
  stop_sequence: null,
  usage: { input_tokens: 10, output_tokens: 10 },
})

const script = [
  // 1. Claude asks for slots.
  () => msg([{ type: "tool_use", id: "tu_1", name: "check_slots", input: { service_id: "svc-mens-cut", preferred_day: "wednesday" } }], "tool_use"),
  // 2. Then books the first one it was given.
  (prev: { messages: { content: unknown }[] }) => {
    const last = prev.messages.at(-1)!.content as { type: string; content: string }[]
    const slots = JSON.parse(last[0].content).slots
    return msg([{ type: "tool_use", id: "tu_2", name: "create_booking", input: { service_id: "svc-mens-cut", date: slots[0].date, start: slots[0].start, stylist_id: slots[0].stylist_id, customer_name: "sam" } }], "tool_use")
  },
  // 3. Final answer with citations.
  () => msg([{ type: "text", text: "Done, Sam. A men's cut is £38 [[svc-mens-cut]] and you're booked for Wednesday. We're closed Mondays [[hours]]." }], "end_turn"),
]

const fakeFetch: typeof fetch = async (_url, init) => {
  const body = JSON.parse(String(init?.body))
  requests.push(body)
  const reply = script[requests.length - 1](body)
  return new Response(JSON.stringify(reply), { status: 200, headers: { "content-type": "application/json" } })
}

async function main() {
  const client = new Anthropic({ apiKey: "test-key", fetch: fakeFetch, maxRetries: 0 })
  const ctx: ToolContext = { knowledge: defaultKnowledge, bookings: [], now, sources: [], offered: [] }
  const res = await aiReply([{ role: "user", text: "Can I get a men's cut on Wednesday? I'm Sam" }], ctx, client)

  assert.equal(requests.length, 3, "three API calls (two tool rounds + final)")
  const first = requests[0] as { model: string; tools: { name: string }[]; output_config: { effort: string }; system: { text: string }[] }
  assert.equal(first.model, "claude-haiku-5-5")
  assert.deepEqual(first.tools.map((t) => t.name), ["get_prices", "check_slots", "create_booking", "handoff"])
  assert.equal(first.output_config.effort, "low")
  assert.ok(first.system[0].text.includes("[[svc-mens-cut]]"), "price list with citation ids in the system prompt")
  const second = requests[1] as { messages: { role: string; content: { type: string; is_error?: boolean }[] }[] }
  assert.equal(second.messages.at(-1)!.content[0].type, "tool_result")
  assert.equal(second.messages.at(-1)!.content[0].is_error, false)

  assert.ok(res.booking, "booking created")
  assert.equal(res.booking!.customerName, "Sam")
  assert.equal(res.mode, "ai")
  assert.ok(!res.reply.includes("[["), "citation markers stripped")
  const kinds = res.sources.map((s) => s.kind)
  for (const k of ["price", "hours", "slots", "booking"]) assert.ok(kinds.includes(k as never), `source chip: ${k}`)
  console.log("✓ tool loop:", res.reply)
  console.log("✓ chips:", res.sources.map((s) => s.label).join(" | "))

  // Refusal → caller falls back to scripted.
  const refusing: typeof fetch = async () => new Response(JSON.stringify(msg([], "refusal")), { status: 200, headers: { "content-type": "application/json" } })
  await assert.rejects(aiReply([{ role: "user", text: "hi" }], { ...ctx, sources: [], offered: [] }, new Anthropic({ apiKey: "x", fetch: refusing, maxRetries: 0 })))
  console.log("✓ refusal throws so the scripted engine takes over")

  // Rate limit → typed SDK error.
  const limited: typeof fetch = async () => new Response(JSON.stringify({ type: "error", error: { type: "rate_limit_error", message: "slow down" } }), { status: 429, headers: { "content-type": "application/json" } })
  await assert.rejects(aiReply([{ role: "user", text: "hi" }], { ...ctx, sources: [], offered: [] }, new Anthropic({ apiKey: "x", fetch: limited, maxRetries: 0 })), Anthropic.RateLimitError)
  console.log("✓ 429 surfaces as Anthropic.RateLimitError")
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

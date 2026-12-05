import "server-only"
import Anthropic from "@anthropic-ai/sdk"
import type { ChatResponse, ChatTurn } from "./types"
import { runTool, toolDefinitions, type ToolContext } from "./tools"
import { nowLine, systemPrompt } from "./prompt"
import { extractCitations, mergeSources } from "./citations"

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY)
export const chatModel = () => process.env.ANTHROPIC_MODEL || "claude-haiku-5-5"

let client: Anthropic | null = null
const getClient = () => (client ??= new Anthropic())

/**
 * One customer turn: a manual tool loop on the Messages API.
 * Throws on API errors so the caller can fall back to the scripted engine.
 */
export async function aiReply(turns: ChatTurn[], ctx: ToolContext, api: Anthropic = getClient()): Promise<ChatResponse> {
  const k = ctx.knowledge
  const messages: Anthropic.MessageParam[] = turns.slice(-16).map((t) => ({ role: t.role, content: t.text }))
  // The API needs the conversation to start with a user turn.
  while (messages.length && messages[0].role !== "user") messages.shift()
  if (!messages.length) throw new Error("No user message")

  const tools = toolDefinitions(k) as Anthropic.Tool[]
  for (let i = 0; i < 6; i++) {
    const res = await api.messages.create({
      model: chatModel(),
      max_tokens: 2048,
      system: [
        { type: "text", text: systemPrompt(k), cache_control: { type: "ephemeral" } },
        { type: "text", text: nowLine(ctx.now) },
      ],
      tools,
      output_config: { effort: "low" },
      messages,
    })

    if (res.stop_reason === "refusal") throw new Error("refusal")

    const toolUses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use")
    if (res.stop_reason === "tool_use" && toolUses.length) {
      messages.push({ role: "assistant", content: res.content })
      const results: Anthropic.ToolResultBlockParam[] = toolUses.map((tu) => {
        const r = runTool(tu.name, tu.input, ctx)
        return { type: "tool_result", tool_use_id: tu.id, content: r.content, is_error: !r.ok }
      })
      // All results go back in one user message so parallel tool calls keep working.
      messages.push({ role: "user", content: results })
      continue
    }

    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim()
    if (!text) throw new Error(`empty reply (${res.stop_reason})`)
    const cited = extractCitations(text, k)
    return {
      reply: cited.text,
      sources: mergeSources(cited.sources, ctx.sources),
      booking: ctx.booking,
      handoff: ctx.handoff,
      offered: ctx.offered.length ? ctx.offered : undefined,
      mode: "ai",
    }
  }
  throw new Error("Tool loop did not finish")
}

export function describeAiError(e: unknown) {
  if (e instanceof Anthropic.RateLimitError) return "The AI provider is busy right now, so this reply is scripted."
  if (e instanceof Anthropic.AuthenticationError) return "The AI key isn't valid, so this reply is scripted."
  if (e instanceof Anthropic.APIError) return "The AI provider returned an error, so this reply is scripted."
  return "Live AI wasn't available for this message, so this reply is scripted."
}

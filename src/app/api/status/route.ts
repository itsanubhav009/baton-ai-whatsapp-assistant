import { connection } from "next/server"
import { chatModel } from "@/lib/assistant/ai"
import { DAILY_AI_LIMIT } from "@/lib/server/rate-limit"

/** Which integrations are live. Never returns secret values. */
export async function GET() {
  await connection()
  const e = process.env
  return Response.json({
    ai: e.ANTHROPIC_API_KEY ? { live: true, model: chatModel(), dailyLimit: DAILY_AI_LIMIT } : { live: false },
    whatsapp: Boolean(e.WHATSAPP_TOKEN && e.WHATSAPP_PHONE_NUMBER_ID && e.WHATSAPP_VERIFY_TOKEN && e.WHATSAPP_APP_SECRET),
    calendar: e.CALCOM_API_KEY && e.CALCOM_EVENT_TYPE_ID ? "Cal.com" : null,
    sharedLimits: Boolean(e.UPSTASH_REDIS_REST_URL && e.UPSTASH_REDIS_REST_TOKEN),
  })
}

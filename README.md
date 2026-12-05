# Baton

**An AI WhatsApp assistant for salons, clinics and service businesses: it answers from the business's own price list and FAQ, offers real appointment times, books them, and hands tricky chats to a person.**

**Live:** https://baton-ai-whatsapp-assistant.vercel.app · **App:** https://baton-ai-whatsapp-assistant.vercel.app/app

![Baton: AI WhatsApp assistant](screenshots/cover.png)

## What it does

- **Live phone simulator as the hero:** visitors message a sample London salon as a customer. They can ask prices, book a slot, or try a complaint to see the hand-off.
- **Answers that show their source:** every AI reply carries chips for the exact price, FAQ item, opening hours or live availability it used. The model cites `[[id]]`s that the app turns into chips.
- **Real booking with tool calling:** Claude uses four tools: `get_prices`, `check_slots`, `create_booking` and `handoff`. Bookings are re-checked against live availability and are only confirmed if the tool succeeds.
- **Human hand-off, animated:** complaints, refunds, reactions and anything medical, or "I'm not sure", pass the chat to a named person. A lime baton travels from the AI to the human, and the chat is flagged amber in the inbox.
- **Shared inbox:** conversation list with filters, a per-conversation AI/person switch, a hand-off banner, staff replies, and a details panel showing the booking and the knowledge used.
- **Knowledge base editor:** services and prices, hours, FAQ, tone, languages and who takes hand-offs. Edits change the simulator's answers straight away.
- **Bookings, escalation rules and analytics:** a booking list split by who made it, rules with a "test a message" box, and an analytics view clearly labelled as sample data.
- **Never breaks:** with no key, once the 20-a-day AI allowance runs out, or if the AI errors or refuses, Baton answers from a scripted engine that uses the same knowledge, tools and chips.

## Screens

| | |
|---|---|
| ![Landing with simulator](screenshots/desktop-landing.png) | ![Inbox with source chips](screenshots/desktop-inbox.png) |
| ![Hand-off to a person](screenshots/desktop-handoff.png) | ![Knowledge base](screenshots/desktop-knowledge.png) |

| Mobile: simulator | Mobile: inbox chat | Mobile: hand-off |
|---|---|---|
| ![Mobile simulator](screenshots/mobile-simulator.png) | ![Mobile chat](screenshots/mobile-chat.png) | ![Mobile hand-off](screenshots/mobile-handoff.png) |

Walkthrough video (mobile, 30 s): [`screenshots/walkthrough.webm`](screenshots/walkthrough.webm) · [MP4](screenshots/walkthrough.mp4)

## Stack

- **Framework:** Next.js 16 (App Router, Cache Components, `after()` for webhook replies), React 19, TypeScript (strict)
- **UI:** HeroUI v3 (React Aria) for buttons, switches, tabs, accordion and toasts; Magic UI (animated beam, border beam, number ticker); Motion; Tailwind CSS v4; Geist and Geist Mono
- **AI:** Anthropic TypeScript SDK, Messages API with a manual tool loop, `claude-haiku-5-5` by default (`ANTHROPIC_MODEL`), low effort for chat latency, cached system prompt
- **Integrations:** WhatsApp Cloud API (Graph API, signature-verified webhook), Cal.com v2, Upstash Redis REST (shared rate limits and conversation memory)
- **Quality:** zod validation on every API input, Playwright smoke tests, a mocked-transport test of the AI loop (`pnpm test:ai`), ESLint

## Architecture

The landing page and app are prerendered Server Components with client islands. Demo data (conversations, bookings, knowledge base, rules) lives in a small browser store built on `useSyncExternalStore`, so it persists in `localStorage` and syncs across tabs. When a customer writes, in the simulator or over WhatsApp, the message goes to `respond()`. That uses Claude with tool calling when `ANTHROPIC_API_KEY` is set and the visitor is within their daily allowance. Otherwise, or on any API error or refusal, it uses the scripted engine. Both share one tool executor (`src/lib/assistant/tools.ts`), which checks prices, finds real slots, books (with a final clash check) or hands off. Both produce the same citation chips. The WhatsApp webhook verifies Meta's signature, acknowledges at once, and generates and sends the reply in `after()`. Conversation memory is kept in Upstash Redis when it's configured.

```mermaid
flowchart LR
  C1[Customer on WhatsApp] -->|webhook, signed| WA[/api/whatsapp/]
  C2[Visitor in the simulator] --> CH[/api/chat/]
  WA --> R{respond}
  CH -->|20/day limit| R
  R -->|key + allowance| AI[Claude tool loop]
  R -->|no key / limit / error| SC[Scripted engine]
  AI --> T[Tools: get_prices · check_slots · create_booking · handoff]
  SC --> T
  T --> KB[(Knowledge base)]
  T --> SL[Slot engine]
  T -->|booking| CAL[Cal.com adapter]
  R -->|reply + source chips| WA & CH
  CH --> Inbox[Shared inbox · browser store]
```

## Run it

```bash
pnpm install
pnpm dev                     # http://localhost:3000, scripted demo mode
```

Checks, tests and images:

```bash
pnpm lint && pnpm typecheck && pnpm build
pnpm test:ai                 # AI tool loop against a mocked API (no key needed)
pnpm start --port 3200 &
pnpm test:e2e                # Playwright smoke tests on :3200
BASE_URL=https://baton-ai-whatsapp-assistant.vercel.app pnpm test:e2e
BASE_URL=https://baton-ai-whatsapp-assistant.vercel.app pnpm shots
```

## Environment variables

Nothing is required. See `.env.example`.

| Variable | Turns on |
|---|---|
| `ANTHROPIC_API_KEY` | Live Claude replies with tool calling (`ANTHROPIC_MODEL` overrides the default `claude-haiku-5-5`; `AI_DAILY_LIMIT` changes the 20/day allowance) |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` | The WhatsApp Cloud API webhook at `/api/whatsapp`: verification, signed inbound messages, replies |
| `CALCOM_API_KEY`, `CALCOM_EVENT_TYPE_ID` | Bookings Baton makes are created in Cal.com |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limits shared across serverless instances, and WhatsApp conversation memory |

The app header shows whether live AI is on. Keys are only read on the server and are never sent to the browser.

## Lighthouse

Mobile, measured on the live site with Lighthouse 13.7.

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` landing + simulator | 99 | 100 | 100 | 100 |
| `/app` inbox | 100 | 100 | 100 | 100 |
| `/app/knowledge` | 100 | 100 | 100 | 100 |
| `/app/bookings` | 100 | 100 | 100 | 100 |
| `/app/escalation` | 100 | 100 | 100 | 100 |
| `/app/analytics` | 100 | 100 | 100 | 100 |

Landing: LCP 1.4 s, TBT 20 ms, CLS 0. Measured 5 December 2026.

## Image credits

No photography. The logo, icons (lucide) and all UI are original to this project. Magic UI components are MIT-licensed.

Hollis & Vane, its stylists, customers, prices and phone numbers are sample content. Numbers use Ofcom's reserved drama range.

---

Built by Boolean Works — [booleanworks.com](https://booleanworks.com) — available for projects like this.

import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BellRing, CalendarCheck2, Inbox, Languages, Quote, ShieldAlert, Tag } from "lucide-react"
import { SiteHeader } from "@/components/site/header"
import { SiteFooter } from "@/components/site/footer"
import { PhoneSimulator } from "@/components/chat/phone-simulator"
import { BeamDiagram } from "@/components/landing/beam-diagram"
import { LandingFaq } from "@/components/landing/faq"
import { DemoTickers } from "@/components/landing/demo-tickers"

export const metadata: Metadata = { alternates: { canonical: "/" } }

const features = [
  { icon: Quote, title: "Answers that show their source", body: "Every reply is grounded in your price list, hours and FAQ, and shows which item it used. Staff can check any answer at a glance." },
  { icon: CalendarCheck2, title: "Books real appointments", body: "Baton checks live availability, offers a few real times, and only confirms once the booking is in the calendar." },
  { icon: ShieldAlert, title: "Knows when to stop", body: "Complaints, refunds, reactions and anything medical go straight to a person. So does anything Baton isn't sure about." },
  { icon: Inbox, title: "One shared inbox", body: "Every chat in one place, with a per-conversation switch between Baton and a person and a clear flag on chats that need you." },
  { icon: BellRing, title: "Escalation rules", body: "Choose the triggers and who hears about them: WhatsApp, SMS or email to the right person, with quiet hours." },
  { icon: Languages, title: "Replies in their language", body: "Customers write in Spanish or Polish, Baton answers in kind, using the same prices and policies." },
]

const steps = [
  { n: "01", title: "Connect your number", body: "Link your WhatsApp Business number through Meta's Cloud API. Your customers keep messaging the number they already have." },
  { n: "02", title: "Add your prices and FAQ", body: "Paste your service list, opening hours and the questions you answer ten times a day. Set the tone and languages." },
  { n: "03", title: "Go live", body: "Baton starts replying in seconds. Watch every chat in the inbox and take over any conversation with one switch." },
]

const integrations = [
  { name: "WhatsApp Cloud API", body: "Webhook at /api/whatsapp: verification, signed inbound messages, replies and read receipts.", tag: "Messaging" },
  { name: "Claude by Anthropic", body: "Tool calling for prices, availability, booking and hand-off. Falls back to scripted answers if a key or limit runs out.", tag: "AI" },
  { name: "Cal.com", body: "Bookings Baton makes are created in your Cal.com calendar when the adapter is switched on.", tag: "Calendar" },
  { name: "Upstash Redis", body: "Shared rate limits and conversation memory across serverless instances.", tag: "Infrastructure" },
]

const faqs = [
  { q: "Will Baton make things up?", a: "It's set up to answer only from your price list, hours, FAQ and live availability, and every answer shows its source. When it doesn't know, it hands the chat to a person instead of guessing." },
  { q: "Can my team still reply?", a: "Yes. Each conversation has a switch between Baton and a person. When someone on the team replies, Baton steps back on that chat until you switch it on again." },
  { q: "Does it work with my existing WhatsApp number?", a: "It uses the WhatsApp Business Platform (Cloud API). An existing number can be moved onto it; Meta's rules apply, including approved templates for messages sent outside a 24-hour customer window." },
  { q: "What happens with medical questions or reactions?", a: "Baton never gives medical advice. It tells the customer a person will reply, points to emergency services when it should, and alerts your team." },
  { q: "Which businesses is it for?", a: "Salons, clinics and service businesses that take bookings and answer the same questions all day on WhatsApp." },
  { q: "How do I get it?", a: "Boolean Works sets Baton up on your number, loads your prices and FAQ, and connects your calendar. Get in touch through booleanworks.com." },
]

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div aria-hidden="true" className="absolute inset-0 bt-grid-bg [mask-image:radial-gradient(70%_60%_at_70%_40%,#000,transparent)]" />
          <div className="bt-container relative grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
            <div>
              <p className="bt-label text-lime">AI WhatsApp assistant</p>
              <h1 className="mt-5 text-display font-semibold text-text">
                Your WhatsApp, answered in seconds. <span className="text-lime">Booked</span> while you work.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                Baton replies to your customers from your own price list and FAQ, offers real appointment times, books them, and hands the tricky chats to a person.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#try" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[6px] bg-lime px-5 font-semibold text-black transition-colors hover:bg-lime-600 lg:hidden">
                  Try the live demo <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <a href="https://booleanworks.com" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[6px] bg-lime px-5 font-semibold text-black transition-colors hover:bg-lime-600 max-lg:hidden">
                  Get Baton for your business <ArrowRight className="size-4" aria-hidden="true" />
                </a>
                <Link href="/app" className="inline-flex min-h-[52px] items-center justify-center rounded-[6px] border border-line-strong px-5 font-semibold text-text transition-colors hover:bg-white/5">
                  Open the inbox
                </Link>
              </div>
              <ul className="mt-10 grid gap-3 text-sm text-muted sm:grid-cols-3">
                {[
                  ["Cites its sources", "Prices and FAQ, never guesses"],
                  ["Books real slots", "Live availability only"],
                  ["Hands off cleanly", "Complaints, refunds, medical"],
                ].map(([t, d]) => (
                  <li key={t} className="border-l border-lime/60 pl-3">
                    <span className="block font-semibold text-text">{t}</span>
                    {d}
                  </li>
                ))}
              </ul>
            </div>
            <div id="try" className="scroll-mt-20">
              <p className="mb-4 text-center font-mono text-xs text-muted">Live demo · you&rsquo;re a customer of a London hair salon</p>
              <PhoneSimulator />
            </div>
          </div>
        </section>

        {/* Beam */}
        <section className="border-b border-line py-20" aria-labelledby="beam-title">
          <div className="bt-container">
            <p className="bt-label">Where it sits</p>
            <h2 id="beam-title" className="mt-3 max-w-2xl text-h1 font-semibold text-text">Between your customers and everything you already use.</h2>
            <div className="mt-10"><BeamDiagram /></div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-16 border-b border-line py-20" aria-labelledby="features-title">
          <div className="bt-container">
            <p className="bt-label">Features</p>
            <h2 id="features-title" className="mt-3 max-w-2xl text-h1 font-semibold text-text">An assistant your front desk can trust.</h2>
            <ul className="mt-12 grid border-t border-l border-line sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <li key={f.title} className="group border-r border-b border-line p-7 transition-colors hover:bg-white/[0.02]">
                  <f.icon className="size-6 text-lime" aria-hidden="true" />
                  <h3 className="mt-5 text-lg font-semibold text-text">{f.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{f.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-16 border-b border-line py-20" aria-labelledby="how-title">
          <div className="bt-container">
            <p className="bt-label">How it works</p>
            <h2 id="how-title" className="mt-3 text-h1 font-semibold text-text">Live in three steps.</h2>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {steps.map((s) => (
                <li key={s.n} className="bt-glass p-7">
                  <span className="font-mono text-sm text-lime">{s.n}</span>
                  <h3 className="mt-6 text-xl font-semibold text-text">{s.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Demo numbers */}
        <section className="border-b border-line py-20" aria-labelledby="demo-title">
          <div className="bt-container">
            <p className="bt-label">Inside this demo</p>
            <h2 id="demo-title" className="mt-3 max-w-2xl text-h1 font-semibold text-text">Loaded with a real-looking salon, so you can push it.</h2>
            <div className="mt-10"><DemoTickers /></div>
            <p className="mt-4 flex items-center gap-2 text-sm text-muted"><Tag className="size-4" aria-hidden="true" /> Edit the price list in the <Link href="/app/knowledge" className="text-lime underline-offset-4 hover:underline">knowledge base</Link> and the phone above answers with your changes.</p>
          </div>
        </section>

        {/* Integrations */}
        <section id="integrations" className="scroll-mt-16 border-b border-line py-20" aria-labelledby="int-title">
          <div className="bt-container">
            <p className="bt-label">Integrations</p>
            <h2 id="int-title" className="mt-3 text-h1 font-semibold text-text">Built in, switched on by keys.</h2>
            <p className="mt-4 max-w-2xl text-muted">Each integration turns on when its environment variables are set. Without them, the demo keeps working on sample data.</p>
            <ul className="mt-10 grid gap-4 sm:grid-cols-2">
              {integrations.map((i) => (
                <li key={i.name} className="bt-glass flex flex-col p-6">
                  <span className="bt-label">{i.tag}</span>
                  <h3 className="mt-3 text-lg font-semibold text-text">{i.name}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{i.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-16 border-b border-line py-20" aria-labelledby="faq-title">
          <div className="bt-container grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="bt-label">FAQ</p>
              <h2 id="faq-title" className="mt-3 text-h1 font-semibold text-text">Questions owners ask first.</h2>
            </div>
            <LandingFaq items={faqs} />
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden py-24">
          <div aria-hidden="true" className="absolute inset-0 bt-grid-bg [mask-image:radial-gradient(60%_80%_at_50%_100%,#000,transparent)]" />
          <div className="bt-container relative text-center">
            <h2 className="mx-auto max-w-3xl text-h1 font-semibold text-text">Want Baton answering your number?</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted">Boolean Works sets it up with your prices, your FAQ and your calendar, then hands you the inbox.</p>
            <a href="https://booleanworks.com" className="mt-8 inline-flex min-h-[52px] items-center gap-2 rounded-[6px] bg-lime px-6 font-semibold text-black transition-colors hover:bg-lime-600">
              Talk to Boolean Works <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}

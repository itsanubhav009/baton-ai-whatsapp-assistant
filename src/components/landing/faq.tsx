"use client"

import { Accordion } from "@heroui/react"

export function LandingFaq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <Accordion className="divide-y divide-line border-y border-line" allowsMultipleExpanded>
      {items.map((f, i) => (
        <Accordion.Item key={f.q} id={`faq-${i}`}>
          <Accordion.Heading>
            <Accordion.Trigger className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-base font-semibold text-text">
              {f.q}
              <Accordion.Indicator className="text-muted" />
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Panel>
            <Accordion.Body className="pb-5 text-[0.9375rem] leading-relaxed text-muted">{f.a}</Accordion.Body>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  )
}

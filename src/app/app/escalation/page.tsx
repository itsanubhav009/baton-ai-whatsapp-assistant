import type { Metadata } from "next"
import { PageHead } from "@/components/app/page-head"
import { EscalationEditor } from "@/components/app/escalation-editor"

export const metadata: Metadata = { title: "Escalation rules", alternates: { canonical: "/app/escalation" } }

export default function EscalationPage() {
  return (
    <>
      <PageHead title="Escalation rules" lead="When Baton should step back and who hears about it. Medical questions and complaints always go to a person." />
      <EscalationEditor />
    </>
  )
}

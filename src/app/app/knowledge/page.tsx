import type { Metadata } from "next"
import { PageHead } from "@/components/app/page-head"
import { KnowledgeEditor } from "@/components/app/knowledge-editor"

export const metadata: Metadata = { title: "Knowledge base", alternates: { canonical: "/app/knowledge" } }

export default function KnowledgePage() {
  return (
    <>
      <PageHead title="Knowledge base" lead="Everything Baton is allowed to say: services and prices, opening hours, FAQ answers, tone and languages. Each item has an id that shows up as a source chip when it's used." />
      <KnowledgeEditor />
    </>
  )
}

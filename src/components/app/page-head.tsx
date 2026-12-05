export function PageHead({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-line px-4 py-6 md:flex-row md:items-end md:justify-between lg:px-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.035em] text-text md:text-3xl">{title}</h1>
        <p className="mt-1.5 max-w-2xl text-[0.9375rem] text-muted">{lead}</p>
      </div>
      {children}
    </div>
  )
}

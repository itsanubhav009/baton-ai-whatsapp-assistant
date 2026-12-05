/** Loading state with the same outer box as the loaded content, so nothing shifts. */
export function AppSkeleton() {
  return (
    <div className="px-4 py-6 lg:px-8" aria-busy="true" aria-label="Loading">
      <div className="h-96 animate-pulse rounded-[10px] bg-white/[0.03]" />
    </div>
  )
}

"use client"

import { Label, Switch } from "@heroui/react"
import { cn } from "@/lib/utils"

/** HeroUI switch styled for Baton. */
export function BtSwitch({
  isSelected,
  onChange,
  label,
  hideLabel = false,
  className,
  testId,
}: {
  isSelected: boolean
  onChange: (v: boolean) => void
  label: string
  hideLabel?: boolean
  className?: string
  testId?: string
}) {
  return (
    <Switch isSelected={isSelected} onChange={onChange} className={cn("min-h-11", className)} data-testid={testId}>
      <Switch.Content className="flex min-h-11 cursor-pointer items-center gap-2.5">
        <Switch.Control className={cn("relative h-6 w-11 shrink-0 rounded-full border transition-colors", isSelected ? "border-lime bg-lime" : "border-line-strong bg-ink-600")}>
          <Switch.Thumb className={cn("absolute top-0.5 left-0.5 size-[1.125rem] rounded-full shadow transition-transform duration-200 ease-spring", isSelected ? "translate-x-5 bg-black" : "translate-x-0 bg-text")} />
        </Switch.Control>
        <Label className={cn("text-sm font-medium text-text", hideLabel && "sr-only")}>{label}</Label>
      </Switch.Content>
    </Switch>
  )
}

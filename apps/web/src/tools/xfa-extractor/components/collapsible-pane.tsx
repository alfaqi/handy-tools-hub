import type { ReactNode } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type CollapsiblePaneProps = {
  title: string
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
  children: ReactNode
  className?: string
  side?: "start" | "middle"
}

export function CollapsiblePane({
  title,
  collapsed,
  onCollapsedChange,
  children,
  className,
  side = "start",
}: CollapsiblePaneProps) {
  if (collapsed) {
    return (
      <div
        className={cn(
          "flex w-11 shrink-0 flex-col items-center gap-2 rounded-xl border bg-card py-2",
          className,
        )}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Expand ${title}`}
          onClick={() => onCollapsedChange(false)}
        >
          {side === "start" ? <ChevronRightIcon /> : <ChevronLeftIcon />}
        </Button>
        <span className="text-xs font-medium text-muted-foreground [writing-mode:vertical-rl] rotate-180">
          {title}
        </span>
      </div>
    )
  }

  return (
    <div className={cn("flex min-h-0 min-w-0 flex-col rounded-xl border bg-card", className)}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-2 py-1.5">
        <span className="truncate text-sm font-medium">{title}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Collapse ${title}`}
          onClick={() => onCollapsedChange(true)}
        >
          {side === "start" ? <ChevronLeftIcon /> : <ChevronRightIcon />}
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
    </div>
  )
}
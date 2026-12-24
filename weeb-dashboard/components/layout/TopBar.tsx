import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * The bar on top of the site and of the panel: one height and one width, so that the logo and
 * the menu stay where they are from one page to the next. 64px with its line.
 */
export function TopBar({
  children,
  after,
  className,
}: {
  children: ReactNode
  /** Under the row, inside the bar: the phone's menu. */
  after?: ReactNode
  className?: string
}) {
  return (
    <header className={cn("border-b-2 border-foreground bg-card", className)}>
      <div className="mx-auto flex h-[62px] max-w-[1400px] items-center gap-2 px-4 md:px-6 lg:px-8">{children}</div>
      {after}
    </header>
  )
}

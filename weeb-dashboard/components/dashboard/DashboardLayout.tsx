"use client"

import type { ReactNode } from "react"
import { AppBar } from "@/components/dashboard/AppBar"
import { MobileNav } from "@/components/dashboard/MobileNav"
import { contentContainer, type ContentWidth } from "@/components/layout/page-width"
import { cn } from "@/lib/utils"

interface DashboardLayoutProps {
  children: ReactNode
  /** The page's heading: each route supplies its own. */
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  /**
   * Content width, applied to the heading and the children at once, so a route cannot
   * give its heading one width and its content another.
   */
  width?: ContentWidth
  /** A control before the title, such as back. Kept out of the <h1>. */
  leading?: ReactNode
}

/**
 * The signed-in pages: the bar on top, the tab bar on phones, and the page's heading in the
 * content, set like the public site's pages.
 */
export function DashboardLayout({
  children,
  title,
  description,
  actions,
  width = "app",
  leading,
}: DashboardLayoutProps) {
  const container = contentContainer(width)
  return (
    <div className="flex h-svh flex-col overflow-hidden bg-background">
      <AppBar />
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto pb-28 md:pb-12">
        {(title || actions) && (
          <div className={cn(container, "flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-5 md:pt-9")}>
            <div className="flex min-w-0 flex-1 basis-[280px] items-start gap-1">
              {leading}
              <div className="min-w-0">
                {title && (
                  <h1 className="break-words font-display text-[28px] leading-[1.15] text-foreground md:text-[38px]">
                    {title}
                  </h1>
                )}
                {description && <div className="mt-2 text-[15px] text-muted-foreground">{description}</div>}
              </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
          </div>
        )}
        <div className={cn(container, "py-6 md:py-8")}>{children}</div>
      </main>
      <MobileNav />
    </div>
  )
}

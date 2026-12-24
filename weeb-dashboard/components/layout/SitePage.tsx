import type { ReactNode } from "react"
import { LandingFooter } from "@/components/landing/LandingFooter"
import { cn } from "@/lib/utils"
import { Header } from "./Header"

/** A public page: the bar, the content at the site's width and the footer. */
export function SitePage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <Header />
      <main className={cn("mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-24 sm:px-6 md:pt-28", className)}>
        {children}
      </main>
      <LandingFooter />
    </div>
  )
}

/** Its title and what it is about, set as on /plugins. */
export function SiteHeading({ title, subtitle }: { title: ReactNode; subtitle?: ReactNode }) {
  return (
    <div className="max-w-[680px]">
      <h1 className="font-display text-[34px] leading-[1.14] [text-wrap:balance] md:text-[52px]">{title}</h1>
      {subtitle && (
        <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground [text-wrap:pretty]">{subtitle}</p>
      )}
    </div>
  )
}

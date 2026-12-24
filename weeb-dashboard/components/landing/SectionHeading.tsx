import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface SectionHeadingProps {
  title: ReactNode
  subtitle?: ReactNode
  className?: string
}

/** The title of a section of the public pages, and the line under it. */
export function SectionHeading({ title, subtitle, className }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-[680px]", className)}>
      <h2 className="font-display text-[30px] leading-[1.12] md:text-[42px]">{title}</h2>
      {subtitle ? (
        <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground [text-wrap:pretty]">{subtitle}</p>
      ) : null}
    </div>
  )
}

/** A word on a tag of the logo's colour, inside a title. */
export const Marker = ({ children }: { children: ReactNode }) => (
  <span className="inline-block -rotate-1 whitespace-nowrap rounded-[14px] border-2 border-foreground bg-cyan-300 px-3 pb-0.5 text-[#14142b] shadow-ledge-sm">
    {children}
  </span>
)

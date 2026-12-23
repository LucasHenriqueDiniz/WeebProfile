import type { ReactNode } from "react"
import { AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

/** The yellow box of the editor: something the person should know before going on. */
export function WizardNotice({
  title,
  children,
  className,
}: {
  title: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("rounded-2xl border-2 border-foreground bg-amber-200 px-3.5 py-2.5 text-[#14142b]", className)}>
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-extrabold">{title}</p>
          <p className="mt-0.5 text-[14px] leading-snug">{children}</p>
        </div>
      </div>
    </div>
  )
}

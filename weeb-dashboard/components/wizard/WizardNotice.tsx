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
    <div className={cn("rounded-xl border-2 border-foreground bg-amber-300 px-3 py-2 text-slate-950", className)}>
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold">{title}</p>
          <p className="text-xs mt-0.5">{children}</p>
        </div>
      </div>
    </div>
  )
}

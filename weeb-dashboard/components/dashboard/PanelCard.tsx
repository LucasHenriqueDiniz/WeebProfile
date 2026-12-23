import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

/** A block at the side of the card's page. No edge underneath: only the card itself has one. */
export function PanelCard({
  icon: Icon,
  title,
  action,
  children,
}: {
  icon: LucideIcon
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="rounded-[20px] border-2 border-foreground bg-card p-4">
      <div className="mb-3 flex min-h-9 items-center gap-2.5">
        <Icon className="h-5 w-5 flex-none text-foreground" aria-hidden />
        <h2 className="min-w-0 flex-1 font-body text-[17px] font-extrabold leading-tight text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Code to copy, wrapped: the address in it has no spaces, hence overflow-wrap:anywhere. */
export function Snippet({ children }: { children: string }) {
  return (
    <pre
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- it scrolls, and the keyboard has to reach it
      tabIndex={0}
      className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-xl bg-muted p-3 font-mono text-[13px] leading-relaxed [overflow-wrap:anywhere]"
    >
      <code className="text-foreground">{children}</code>
    </pre>
  )
}

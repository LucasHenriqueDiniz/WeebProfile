import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

/** The blocks next to a card as one panel, with a line between them instead of a box around each. */
export const PanelGroup = ({ children }: { children: ReactNode }) => (
  <div className="divide-y-2 divide-border overflow-hidden rounded-[20px] border-2 border-foreground bg-card empty:hidden">
    {children}
  </div>
)

/** One of the blocks of a PanelGroup. */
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
    <section className="px-5 py-4">
      <div className="mb-2 flex min-h-9 items-center gap-2.5">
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

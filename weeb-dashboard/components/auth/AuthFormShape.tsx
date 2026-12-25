import { cn } from "@/lib/utils"

const BAR = "rounded-xl bg-foreground/10"

/** Clerk's form before Clerk draws it, box for box: the card does not change size when it comes. */
export function AuthFormShape({ fields = 1, className }: { fields?: number; className?: string }) {
  return (
    <div aria-hidden className={className}>
      <div className="grid gap-3">
        <div className="h-12 rounded-xl bg-foreground/80" />
        <div className={cn(BAR, "h-12")} />
      </div>
      <div className="flex h-[59px] items-center gap-3">
        <div className="h-0.5 flex-1 bg-border" />
        <div className="h-3 w-6 rounded bg-foreground/10" />
        <div className="h-0.5 flex-1 bg-border" />
      </div>
      <div className="space-y-8">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index}>
            <div className="mb-3 h-[17px] w-20 rounded bg-foreground/10" />
            <div className={cn(BAR, "h-12")} />
          </div>
        ))}
      </div>
      <div className={cn(BAR, "mt-[38px] h-12")} />
    </div>
  )
}

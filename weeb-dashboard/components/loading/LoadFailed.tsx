import { RotateCw } from "lucide-react"
import { BUTTON_PRIMARY, STICKER } from "@/components/landing/sticker"
import { cn } from "@/lib/utils"
import { loadingText } from "./loading-text"

/**
 * A page that did not arrive: its code, its texts or its data. Says so and tries again, with a
 * full reload, because a file that failed once is not asked for again in the same page.
 */
export default function LoadFailed() {
  const text = loadingText()
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <LoadFailedCard />
      <a href="/" className="sr-only focus:not-sr-only">
        {text.home}
      </a>
    </div>
  )
}

/** The same inside a page that has its bars. */
export function LoadFailedCard({ onRetry = () => window.location.reload() }: { onRetry?: () => void }) {
  const text = loadingText()
  return (
    <div role="alert" className={cn(STICKER, "w-full max-w-[440px] p-6 text-center sm:p-8")}>
      <img src="/sora/sora-lost.webp" alt="" width={440} height={393} className="mx-auto h-auto w-[150px]" />
      <h1 className="mt-4 font-display text-[26px] leading-tight">{text.failed}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{text.failedHint}</p>
      <button type="button" onClick={onRetry} className={cn(BUTTON_PRIMARY, "mt-5 w-full")}>
        <RotateCw className="h-5 w-5" aria-hidden />
        {text.retry}
      </button>
    </div>
  )
}

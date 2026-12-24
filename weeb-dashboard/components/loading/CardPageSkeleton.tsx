import { STICKER } from "@/components/landing/sticker"
import { contentContainer } from "@/components/layout/page-width"
import { cn } from "@/lib/utils"
import { loadingText } from "./LoadingScreen"

const BAR = "animate-pulse rounded-lg bg-muted"

/**
 * The card's page before the card is known: the same boxes in the same places, so what loads
 * takes its place and nothing moves. It also stands in while the page's own code arrives,
 * before the translations, hence no component that needs any of the two.
 */
export default function CardPageSkeleton() {
  return (
    <div className="flex h-svh flex-col overflow-hidden bg-background">
      <span role="status" className="sr-only">
        {loadingText()}
      </span>
      <div
        aria-hidden
        className="hidden h-[70px] flex-none items-center gap-6 border-b-2 border-foreground bg-card px-6 md:flex lg:px-8"
      >
        <div className={cn(BAR, "h-9 w-40")} />
        <div className={cn(BAR, "h-5 w-24")} />
      </div>
      <div aria-hidden className={cn(contentContainer(), "min-h-0 flex-1 overflow-hidden pt-5 md:pt-9")}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pl-9">
          <div className="space-y-2.5">
            <div className={cn(BAR, "h-8 w-60 md:h-11 md:w-[420px]")} />
            <div className={cn(BAR, "h-5 w-36")} />
          </div>
          <div className="-ml-9 flex gap-2 md:ml-0">
            <div className={cn(BAR, "h-11 w-24 rounded-xl")} />
            <div className={cn(BAR, "h-11 w-12 rounded-xl sm:w-32")} />
          </div>
        </div>
        <div className="grid items-start gap-5 py-6 md:py-8 lg:grid-cols-[minmax(0,467px)_minmax(0,1fr)] lg:gap-6">
          <div className={cn(STICKER, "space-y-3 p-5 lg:col-start-2 lg:row-start-1")}>
            <div className={cn(BAR, "h-6 w-3/4")} />
            <div className={cn(BAR, "h-10 w-full")} />
            <div className={cn(BAR, "h-12 w-full rounded-2xl")} />
            <div className={cn(BAR, "h-24 w-full rounded-xl")} />
            <div className={cn(BAR, "h-6 w-2/5")} />
          </div>
          <div
            className={
              "overflow-hidden rounded-[20px] border-2 border-foreground bg-card lg:col-start-1 lg:row-start-1"
            }
          >
            <div className="h-12 border-b-2 border-foreground" />
            {/* The card: a picture and its lines, then a chart and its rows. */}
            <div className="bg-paper p-3 md:p-6">
              <div className="mx-auto max-w-[415px] space-y-4 py-1">
                <div className="flex items-center gap-3">
                  <div className={cn(BAR, "h-12 w-12 rounded-full")} />
                  <div className="space-y-2">
                    <div className={cn(BAR, "h-4 w-32")} />
                    <div className={cn(BAR, "h-3 w-24")} />
                  </div>
                </div>
                <div className={cn(BAR, "h-3 w-full")} />
                {["w-11/12", "w-4/5", "w-full", "w-3/4", "w-5/6", "w-2/3", "w-4/5", "w-1/2"].map((width, index) => (
                  <div key={index} className={cn(BAR, "h-4", width)} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div
        aria-hidden
        className="h-[calc(4rem+2px+env(safe-area-inset-bottom))] flex-none border-t-2 border-foreground bg-card md:hidden"
      />
    </div>
  )
}

import { ArrowLeft } from "lucide-react"
import { BUTTON_PRIMARY, BUTTON_SECONDARY } from "@/components/landing/sticker"
import { useNoIndex } from "@/hooks/useNoIndex"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { SitePage } from "./SitePage"

/**
 * What the router shows for an address no route matches. It used to be the router's
 * own bare "Not Found", with no header and no way back.
 *
 * Pages answers 200 for every path (public/_redirects sends them all to index.html),
 * so a search engine cannot tell this page from a real one by the status. The robots
 * meta, present only while this page is on screen, keeps it out of the index.
 */
export default function NotFoundPage() {
  const t = useTranslations("notFoundPage")

  useNoIndex()

  return (
    <SitePage>
      <div className="mx-auto grid max-w-[900px] items-center gap-x-12 gap-y-8 md:min-h-[440px] md:grid-cols-[minmax(0,1fr)_340px]">
        <div className="max-md:order-2">
          <h1 className="font-display text-[34px] leading-[1.14] [text-wrap:balance] md:text-[46px]">{t("title")}</h1>
          <p className="mt-3 max-w-[460px] text-[17px] leading-relaxed text-muted-foreground">{t("description")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/" className={cn(BUTTON_PRIMARY, "max-sm:w-full")}>
              <ArrowLeft className="h-5 w-5" aria-hidden />
              {t("backHome")}
            </Link>
            <Link href="/plugins" className={cn(BUTTON_SECONDARY, "max-sm:w-full")}>
              {t("plugins")}
            </Link>
          </div>
        </div>
        {/* A README whose card is not there. */}
        <div aria-hidden className="relative mx-auto w-full max-w-[340px]">
          <div className="overflow-hidden rounded-[20px] border-2 border-foreground bg-card shadow-ledge">
            <p className="border-b-2 border-foreground px-4 py-2 font-mono text-[14px] font-medium">404.md</p>
            <div className="bg-paper px-5 pt-5">
              <div className="rounded-xl border-2 border-dashed border-foreground/35 pt-4">
                <p className="text-center font-display text-[64px] leading-none">404</p>
                <img
                  src="/sora/sora-lost.webp"
                  alt=""
                  width={440}
                  height={393}
                  className="mx-auto mt-2 h-auto w-[210px]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </SitePage>
  )
}

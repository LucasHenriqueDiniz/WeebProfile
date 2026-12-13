import { useEffect } from "react"
import { ArrowLeft } from "lucide-react"
import { Header } from "@/components/layout/Header"
import { LandingFooter } from "@/components/landing/LandingFooter"
import { BUTTON_PRIMARY, STICKER } from "@/components/landing/sticker"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"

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

  useEffect(() => {
    const meta = document.createElement("meta")
    meta.name = "robots"
    meta.content = "noindex"
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  return (
    <div className="relative bg-background">
      <Header />
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-28">
        <div className={cn(STICKER, "px-6 py-14 text-center")}>
          <p className="font-heading text-5xl font-extrabold text-foreground">404</p>
          <h1 className="mt-3 font-heading text-3xl font-extrabold text-foreground">{t("title")}</h1>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">{t("description")}</p>
          <Link href="/" className={cn(BUTTON_PRIMARY, "mt-6")}>
            <ArrowLeft className="h-4 w-4" />
            {t("backHome")}
          </Link>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}

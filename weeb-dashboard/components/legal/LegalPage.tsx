import { ArrowLeft } from "lucide-react"
import { LandingFooter } from "@/components/landing/LandingFooter"
import { Header } from "@/components/layout/Header"
import { useDocumentTitle } from "@/hooks/useDocumentTitle"
import type { Locale } from "@/i18n/config"
import { Link } from "@/i18n/navigation"
import { useLocale, useTranslations } from "@/i18n/use-translations"
import { LEGAL_TEXTS, LEGAL_UPDATED_AT } from "@/lib/legal"

const CONTACT_URL = "https://github.com/LucasHenriqueDiniz/WeebProfile/issues"
const LINK = "font-semibold text-foreground underline underline-offset-4 hover:text-cyan-600 dark:hover:text-cyan-400"

/** /terms and /privacy: the same page around a different text. */
export function LegalPage({ page }: { page: "terms" | "privacy" }) {
  const t = useTranslations("legal")
  const locale = useLocale()
  const text = (LEGAL_TEXTS[locale.slice(0, 2) as Locale] ?? LEGAL_TEXTS.en)[page]
  const other = page === "terms" ? "privacy" : "terms"
  useDocumentTitle(text.title)

  // A date without a time is midnight UTC, so it is formatted in UTC: the same day for everyone.
  const updatedAt = new Date(LEGAL_UPDATED_AT[page]).toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" })

  return (
    <div className="relative bg-background">
      <Header />
      <main className="mx-auto max-w-2xl px-6 pb-24 pt-28">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("backHome")}
        </Link>

        <h1 className="mt-6 font-heading text-4xl font-extrabold leading-tight tracking-tight text-foreground">
          {text.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("updatedAt", { date: updatedAt })}</p>
        <p className="mt-6 text-[17px] leading-relaxed text-foreground">{text.intro}</p>

        {text.sections.map((section) => (
          <section key={section.heading} className="mt-9">
            <h2 className="font-heading text-xl font-bold text-foreground">{section.heading}</h2>
            {section.body.map((block, index) =>
              typeof block === "string" ? (
                <p key={index} className="mt-3 leading-relaxed text-muted-foreground">
                  {block}
                </p>
              ) : (
                <ul key={index} className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
                  {block.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )
            )}
          </section>
        ))}

        <section className="mt-9">
          <h2 className="font-heading text-xl font-bold text-foreground">{t("contact")}</h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            {t("contactText")}{" "}
            <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
              {t("contactLink")}
            </a>
          </p>
          <p className="mt-6">
            <Link href={`/${other}`} className={LINK}>
              {LEGAL_TEXTS[locale.slice(0, 2) as Locale]?.[other].title ?? LEGAL_TEXTS.en[other].title}
            </Link>
          </p>
        </section>
      </main>
      <LandingFooter />
    </div>
  )
}

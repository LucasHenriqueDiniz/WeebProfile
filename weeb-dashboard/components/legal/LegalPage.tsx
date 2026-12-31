import { TextPage } from "@/components/layout/TextPage"
import type { Locale } from "@/i18n/config"
import { Link } from "@/i18n/navigation"
import { useLocale, useTranslations } from "@/i18n/use-translations"
import { LEGAL_TEXTS, LEGAL_UPDATED_AT } from "@/lib/legal"
import { RIOT_NOTICE } from "@/lib/legal/riot-notice"

const CONTACT_URL = "https://github.com/LucasHenriqueDiniz/WeebProfile/issues"
const LINK = "font-extrabold text-link underline decoration-2 underline-offset-4"

/** /terms and /privacy: the same page around a different text. */
export function LegalPage({ page }: { page: "terms" | "privacy" }) {
  const t = useTranslations("legal")
  const locale = useLocale()
  const texts = LEGAL_TEXTS[locale.slice(0, 2) as Locale] ?? LEGAL_TEXTS.en
  const text = texts[page]
  const other = page === "terms" ? "privacy" : "terms"

  // A date without a time is midnight UTC, so it is formatted in UTC: the same day for everyone.
  const updatedAt = new Date(LEGAL_UPDATED_AT[page]).toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" })

  return (
    <TextPage
      key={page}
      title={text.title}
      intro={text.intro}
      note={t("updatedAt", { date: updatedAt })}
      indexLabel={t("index")}
      sections={text.sections}
    >
      {page === "terms" && (
        <p lang="en" className="mb-6 text-[16px] leading-[1.7]">
          {RIOT_NOTICE}
        </p>
      )}
      <h2 className="font-display text-[22px] leading-tight">{t("contact")}</h2>
      <p className="mt-3 text-[16px] leading-[1.7]">
        {t("contactText")}{" "}
        <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
          {t("contactLink")}
        </a>
      </p>
      <Link href={`/${other}`} className={`mt-4 inline-flex min-h-11 items-center text-[16px] ${LINK}`}>
        {texts[other].title}
      </Link>
    </TextPage>
  )
}

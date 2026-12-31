"use client"

import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { Logo } from "@/components/layout/Logo"
import { RIOT_NOTICE } from "@/lib/legal/riot-notice"
import { SectionLink, type LandingSection } from "./SectionLink"

const GITHUB_REPO_URL = "https://github.com/LucasHenriqueDiniz/WeebProfile"

export function LandingFooter() {
  const t = useTranslations("landing")

  const columns: Array<{
    heading: string
    links: Array<{ label: string; href?: string; section?: LandingSection; external?: boolean }>
  }> = [
    {
      heading: t("footer.product"),
      // Sections go through SectionLink: this footer is also on /plugins, where a bare
      // "#plugins" did nothing.
      links: [
        { label: t("nav.plugins"), section: "plugins" },
        { label: t("nav.templates"), section: "templates" },
        { label: t("nav.repos"), section: "repos" },
        { label: t("nav.styles"), section: "styles" },
      ],
    },
    {
      heading: t("footer.project"),
      links: [
        { label: t("footer.repo"), href: GITHUB_REPO_URL, external: true },
        { label: t("footer.gallery"), href: "/plugins" },
        // Issues, not Discussions: Discussions are off on the repo, and that link was a 404.
        { label: t("footer.discussions"), href: `${GITHUB_REPO_URL}/issues`, external: true },
      ],
    },
    {
      heading: t("footer.legal"),
      links: [
        { label: t("footer.terms"), href: "/terms" },
        { label: t("footer.privacy"), href: "/privacy" },
      ],
    },
  ]

  const linkClass =
    "inline-flex min-h-9 items-center text-[15px] text-muted-foreground transition-colors hover:text-foreground hover:underline hover:underline-offset-4"

  return (
    <footer className="border-t-2 border-foreground bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-10 px-5 py-10 sm:px-6">
        <div className="max-w-[300px]">
          <Logo href="/" />
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">{t("footer.tagline")}</p>
        </div>
        <div className="flex flex-wrap gap-x-14 gap-y-8">
          {columns.map((col) => (
            <nav key={col.heading} aria-label={col.heading} className="flex flex-col">
              <h2 className="mb-1 font-body text-[14px] font-extrabold">{col.heading}</h2>
              {col.links.map((link) =>
                link.section ? (
                  <SectionLink key={link.label} section={link.section} className={linkClass}>
                    {link.label}
                  </SectionLink>
                ) : link.external ? (
                  <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {link.label}
                  </a>
                ) : (
                  <Link key={link.label} href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                )
              )}
            </nav>
          ))}
        </div>
      </div>
      <p lang="en" className="mx-auto max-w-6xl px-5 pb-6 text-[12px] leading-relaxed text-muted-foreground sm:px-6">
        {RIOT_NOTICE}
      </p>
    </footer>
  )
}

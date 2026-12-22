"use client"

import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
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

  return (
    <footer className="border-t border-border/60 bg-muted/50 dark:bg-muted/30">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-10 px-6 py-11">
        <div className="max-w-[280px]">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/sora/sora-head.png" alt="" className="h-6 w-6 object-contain" />
            <img src="/weebprofile.png" alt="WeebProfile" className="h-[18px] w-auto object-contain" />
          </Link>
          <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground/80">{t("footer.tagline")}</p>
        </div>
        <div className="flex flex-wrap gap-14">
          {columns.map((col) => (
            <div key={col.heading} className="flex flex-col gap-2.5">
              <div className="text-[11.5px] font-semibold tracking-[0.12em] text-muted-foreground/60">
                {col.heading}
              </div>
              {col.links.map((link) =>
                link.section ? (
                  <SectionLink
                    key={link.label}
                    section={link.section}
                    className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </SectionLink>
                ) : link.external ? (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                ) : link.href?.startsWith("/") ? (
                  <Link
                    key={link.label}
                    href={link.href}
                    className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                ) : (
                  <a
                    key={link.label}
                    href={link.href}
                    className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                )
              )}
            </div>
          ))}
        </div>
      </div>
    </footer>
  )
}

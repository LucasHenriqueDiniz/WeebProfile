"use client"

import { ChevronDown, Plus } from "lucide-react"
import { BUTTON_PRIMARY_SM } from "@/components/landing/sticker"
import { Logo } from "@/components/layout/Logo"
import { PreferencesMenu } from "@/components/layout/preferences"
import { Link, usePathname } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { MAX_SVGS_FREE_TIER } from "@/lib/config/plan"
import { cn } from "@/lib/utils"
import { useSvgStore } from "@/stores/svg-store"
import { UserAvatar, UserMenu, useDisplayName } from "./UserMenu"

/**
 * The signed-in pages' bar on a tablet and up. It was a rail with two links, a counter and a
 * switch to widen it; across the top they fit in one line and the cards get the whole width.
 * The phone has its own tab bar (MobileNav).
 */
export function AppBar() {
  const t = useTranslations("sidebar")
  const pathname = usePathname()
  const name = useDisplayName()
  const count = useSvgStore((state) => state.svgs.length)
  const items = [
    { label: t("mySvgs"), href: "/dashboard", active: pathname === "/dashboard" },
    { label: t("settings"), href: "/dashboard/settings", active: pathname.startsWith("/dashboard/settings") },
  ]

  return (
    <header className="hidden flex-none border-b-2 border-foreground bg-card md:block">
      <div className="mx-auto flex h-[68px] max-w-[1400px] items-center gap-3 px-6 lg:px-8">
        <Logo href="/dashboard" />
        <nav aria-label={t("navigation")} className="ml-4 flex items-center gap-1">
          {items.map(({ label, href, active }) => (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-2 rounded-xl px-3.5 text-[15px] font-bold transition-colors",
                active ? "bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              {label}
              {href === "/dashboard" && count > 0 && (
                <span
                  title={`${count}/${MAX_SVGS_FREE_TIER} ${t("svgsUsed")}`}
                  className={cn("font-mono text-[13px]", !active && count >= MAX_SVGS_FREE_TIER && "text-foreground")}
                >
                  {count}/{MAX_SVGS_FREE_TIER}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <PreferencesMenu />
          <UserMenu
            side="bottom"
            trigger={
              <button
                type="button"
                aria-label={name}
                className="flex h-11 items-center gap-1.5 rounded-xl px-1.5 hover:bg-accent"
              >
                <UserAvatar className="h-8 w-8" />
                <span className="hidden max-w-[140px] truncate text-[15px] font-bold lg:inline">{name}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
              </button>
            }
          />
          <Link href="/dashboard/new" className={cn(BUTTON_PRIMARY_SM, "ml-1")}>
            <Plus className="h-4 w-4" strokeWidth={3} aria-hidden />
            {t("createNew")}
          </Link>
        </div>
      </div>
    </header>
  )
}

"use client"

import { LayoutGrid, Plus, Settings, type LucideIcon } from "lucide-react"
import { UserAvatar, UserMenu } from "@/components/dashboard/UserMenu"
import { Link, usePathname } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"

const TAB = "flex h-full w-[76px] flex-col items-center justify-center gap-0.5 text-[13px] font-bold"

/**
 * The phone's tab bar: the library, a raised "new" button, settings and the account.
 * The account menu carries language and theme, which have no other place on a phone.
 */
export function MobileNav() {
  const t = useTranslations("sidebar")
  const pathname = usePathname()
  const tab = (href: string, label: string, Icon: LucideIcon, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(TAB, active ? "text-foreground" : "text-muted-foreground")}
    >
      <span className={cn("rounded-[10px] px-3.5 py-1", active && "bg-cyan-300 text-[#14142b]")}>
        <Icon className="h-5 w-5" />
      </span>
      {label}
    </Link>
  )

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t-2 border-foreground bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label={t("navigation")}
    >
      <div className="flex h-16 items-center justify-around px-1">
        {tab("/dashboard", t("mySvgs"), LayoutGrid, pathname === "/dashboard")}

        <Link
          href="/dashboard/new"
          aria-label={t("createNew")}
          className="-mt-8 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-foreground bg-primary text-primary-foreground shadow-ledge-sm active:translate-y-[3px] active:shadow-none"
        >
          <Plus className="h-7 w-7" strokeWidth={3} />
        </Link>

        {tab("/dashboard/settings", t("settings"), Settings, pathname.startsWith("/dashboard/settings"))}

        <UserMenu
          withPreferences
          trigger={
            <button type="button" className={cn(TAB, "text-muted-foreground")}>
              <UserAvatar className="h-7 w-7" textClassName="text-[13px]" />
              {t("user")}
            </button>
          }
        />
      </div>
    </nav>
  )
}

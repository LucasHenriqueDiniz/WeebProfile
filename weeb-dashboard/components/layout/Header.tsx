import { useState } from "react"
import { ChevronDown, Github, Home, LogOut, Menu, Settings, X } from "lucide-react"
import { BUTTON_ICON, BUTTON_PRIMARY_SM, BUTTON_SECONDARY_SM } from "@/components/landing/sticker"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { seemsSignedIn, useAuth } from "@/hooks/useAuth"
import { Link, usePathname, useRouter } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { Logo } from "./Logo"
import { LanguageSwitch, PreferencesMenu, ThemeSwitch } from "./preferences"
import { TopBar } from "./TopBar"

const REPO = "https://github.com/LucasHenriqueDiniz/WeebProfile"

function UserAvatar({ src, name }: { src: string | null; name: string }) {
  // The fallback is React state: the version before this wrote innerHTML into a node
  // React owns, with user data in it.
  const [failed, setFailed] = useState(false)
  return (
    <span className="flex h-8 w-8 flex-none overflow-hidden rounded-full">
      {src && !failed ? (
        <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-pink-300 text-sm font-bold text-[#14142b]">
          {name.charAt(0).toUpperCase() || "?"}
        </span>
      )}
    </span>
  )
}

/**
 * The public site's bar (landing, /plugins, /templates). The same bar as the signed-in pages'
 * (components/dashboard/AppBar): the site and the panel are one place. On a phone the links,
 * the language and the theme go into a sheet.
 */
export function Header({
  className,
  account = true,
}: {
  className?: string
  /** Off where the page itself is the way in, which has the same two buttons. */
  account?: boolean
}) {
  const t = useTranslations("header")
  const tNav = useTranslations("landing.nav")
  const pathname = usePathname()
  const router = useRouter()
  const { user, loading, signOut } = useAuth()
  // The buttons of who is signed in from the start, and not the visitor's for a moment first.
  const member = !!user || (loading && seemsSignedIn())
  const [menuOpen, setMenuOpen] = useState(false)

  // Only the plugin gallery. Templates, Repos and Styles were here too; the owner took
  // them out ("não faz sentido ter"): the landing already walks through them.
  const items = [{ label: tNav("plugins"), href: "/plugins", active: pathname.startsWith("/plugins") }]

  const name = user?.user_metadata.user_name || user?.user_metadata.full_name || user?.email || ""
  const avatar = user?.user_metadata.avatar_url || user?.user_metadata.picture || null
  const handleSignOut = async () => {
    await signOut()
    router.push("/login")
  }
  const github = (
    <a href={REPO} target="_blank" rel="noopener noreferrer" className={BUTTON_ICON} aria-label="GitHub">
      <Github className="h-5 w-5" aria-hidden />
    </a>
  )

  const menu = (
    <div className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t-2 border-foreground px-4 pb-6 pt-2 sm:px-6 md:hidden">
      <ul className="divide-y divide-border">
        {[
          ...items,
          member
            ? { label: t("settings"), href: "/dashboard/settings", active: false }
            : { label: tNav("signIn"), href: "/login", active: false },
        ].map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={() => setMenuOpen(false)}
              aria-current={item.active ? "page" : undefined}
              className="flex min-h-14 items-center text-[19px] font-extrabold"
            >
              {item.label}
            </Link>
          </li>
        ))}
        {user && (
          <li>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex min-h-14 w-full items-center text-left text-[19px] font-extrabold text-destructive"
            >
              {t("signOut")}
            </button>
          </li>
        )}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <LanguageSwitch />
        <ThemeSwitch />
        {github}
      </div>
    </div>
  )

  return (
    <TopBar
      // right-scroll-lock, not right-0: an open menu or dialog hides the scrollbar,
      // and with right-0 the header grew by its width and slid sideways (globals.css).
      className={cn("fixed left-0 right-scroll-lock top-0 z-50", className)}
      after={menuOpen && menu}
    >
      <Logo href="/" compact />
      <div className="ml-4 hidden items-center gap-1 md:flex">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "flex h-11 items-center rounded-xl px-3.5 text-[15px] font-bold transition-colors",
              item.active
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="ml-auto flex flex-none items-center gap-2">
        <div className="hidden items-center md:flex">
          <PreferencesMenu />
          {github}
        </div>
        {member ? (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger
                disabled={!user}
                aria-label={t("myAccount")}
                className="hidden h-11 items-center gap-1.5 rounded-xl px-1.5 hover:bg-accent md:flex"
              >
                {user ? (
                  <UserAvatar src={avatar} name={name} />
                ) : (
                  <span className="h-8 w-8 rounded-full bg-foreground/10" />
                )}
                {/* From 1280px only: at 1024 the name pushed the menu past the edge. */}
                <span className="hidden max-w-[120px] truncate text-[15px] font-bold xl:inline">{name}</span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={10} className="w-60">
                <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard">
                    <Home className="mr-2 h-4 w-4" aria-hidden />
                    {t("dashboard")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/settings">
                    <Settings className="mr-2 h-4 w-4" aria-hidden />
                    {t("settings")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                  <LogOut className="mr-2 h-4 w-4" aria-hidden />
                  {t("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Link href="/dashboard" className={BUTTON_PRIMARY_SM}>
              {t("dashboard")}
            </Link>
          </>
        ) : account ? (
          <>
            <Link href="/login" className={cn(BUTTON_SECONDARY_SM, "hidden md:inline-flex")}>
              {tNav("signIn")}
            </Link>
            <Link href="/signup" className={BUTTON_PRIMARY_SM}>
              {tNav("cta")}
            </Link>
          </>
        ) : null}
        <button
          type="button"
          className={cn(BUTTON_ICON, "-mr-2 text-foreground md:hidden")}
          aria-label={menuOpen ? t("closeMenu") : t("openMenu")}
          // No aria-controls: the sheet is rendered only while open, so closed it would
          // point at an id that is not in the DOM. aria-expanded carries the state.
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X className="h-6 w-6" aria-hidden /> : <Menu className="h-6 w-6" aria-hidden />}
        </button>
      </div>
    </TopBar>
  )
}

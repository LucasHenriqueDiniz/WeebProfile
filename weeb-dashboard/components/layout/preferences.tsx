"use client"

import type { ReactNode } from "react"
import { ChevronDown, Languages, Monitor, Moon, Sun } from "lucide-react"
import { useTranslation } from "react-i18next"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SEGMENTED, segment } from "@/components/landing/sticker"
import { locales, localeNames, type Locale } from "@/i18n/config"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme-store"

/**
 * Language and theme, chosen in place.
 *
 * The header used to open a dialog with a search box for three languages, and that
 * dialog sent the visitor to /en/<page>, a route that does not exist: picking a
 * language ended on "Not Found" with the language unchanged. i18next already keeps
 * the choice (localStorage, see i18n/setup.ts), so switching is one call.
 */

const THEMES = [
  { id: "light", Icon: Sun },
  { id: "dark", Icon: Moon },
  { id: "system", Icon: Monitor },
] as const
type ThemeId = (typeof THEMES)[number]["id"]

export function useLanguage() {
  const { i18n } = useTranslation()
  const current = (i18n.resolvedLanguage ?? i18n.language ?? "en").slice(0, 2)
  const language = ((locales as readonly string[]).includes(current) ? current : "en") as Locale
  return { language, setLanguage: (next: Locale) => void i18n.changeLanguage(next) }
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: ReadonlyArray<{ id: T; label: string; content: ReactNode }>
  onChange: (id: T) => void
}) {
  return (
    <div role="group" aria-label={label} className={SEGMENTED}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          aria-label={option.label}
          title={option.label}
          onClick={() => onChange(option.id)}
          className={cn(segment(option.id === value), "min-w-10 justify-center px-2")}
        >
          {option.content}
        </button>
      ))}
    </div>
  )
}

/** PT · EN · ES, the current one filled. */
export function LanguageSwitch() {
  const t = useTranslations("header")
  const { language, setLanguage } = useLanguage()
  return (
    <Segmented
      label={t("language")}
      value={language}
      onChange={setLanguage}
      options={locales.map((id) => ({ id, label: localeNames[id] ?? id, content: id.toUpperCase() }))}
    />
  )
}

/** Light · dark · system, as icons. */
export function ThemeSwitch() {
  const t = useTranslations("settings.appearance")
  const { theme, setTheme } = useThemeStore()
  return (
    <Segmented<ThemeId>
      label={t("theme")}
      value={theme}
      onChange={setTheme}
      options={THEMES.map(({ id, Icon }) => ({
        id,
        label: t(`themeOptions.${id}`),
        content: <Icon className="h-4 w-4" />,
      }))}
    />
  )
}

/** One button that shows both choices ("PT ☀") and opens a small menu with the two lists. */
export function PreferencesMenu({ className }: { className?: string }) {
  const t = useTranslations("header")
  const tTheme = useTranslations("settings.appearance")
  const { language, setLanguage } = useLanguage()
  const { theme, setTheme } = useThemeStore()
  const Current = THEMES.find((option) => option.id === theme)?.Icon ?? Monitor
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("preferences")}
        className={cn(
          "inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-bold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          className
        )}
      >
        <Languages className="h-4 w-4" aria-hidden />
        {language.toUpperCase()}
        <span aria-hidden className="mx-0.5 h-4 w-px bg-current opacity-30" />
        <Current className="h-4 w-4" aria-hidden />
        <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-56">
        <DropdownMenuLabel>{t("language")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={language} onValueChange={(value) => setLanguage(value as Locale)}>
          {locales.map((id) => (
            <DropdownMenuRadioItem key={id} value={id} className="gap-1">
              <span className="w-8 font-mono text-[13px] font-bold text-muted-foreground">{id.toUpperCase()}</span>
              {localeNames[id]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{tTheme("theme")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as ThemeId)}>
          {THEMES.map(({ id, Icon }) => (
            <DropdownMenuRadioItem key={id} value={id} className="gap-2">
              <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
              {tTheme(`themeOptions.${id}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

"use client"

import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  DEFAULT_THEME_VARIABLES,
  DEFAULT_THEME_VARIABLE_LABELS,
  customThemeBase,
  defaultThemes as themesFromPlugins,
  terminalThemes,
} from "@weeb/weeb-plugins/themes"
import React, { useCallback, useEffect, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Check, ChevronDown, Play, RotateCcw } from "lucide-react"
import { useTranslations } from "@/i18n/use-translations"

export interface StyleConfigurationProps {
  style: "default" | "terminal"
  size: "half" | "full"
  theme: string
  hideTerminalEmojis: boolean
  hideTerminalHeader: boolean
  fontFamily: string
  terminalHeaderText: string
  customCss: string
  customThemeColors: Record<string, string>
  colorMode: "fixed" | "auto"
  setStyle: (style: "default" | "terminal") => void
  setSize: (size: "half" | "full") => void
  setTheme: (theme: string) => void
  setHideTerminalEmojis: (value: boolean) => void
  setHideTerminalHeader: (value: boolean) => void
  setFontFamily: (value: string) => void
  setColorMode: (value: "fixed" | "auto") => void
  setTerminalHeaderText: (value: string) => void
  setCustomCss: (css: string) => void
  setCustomThemeColor: (variable: string, value: string) => void
  resetCustomThemeColors: () => void
  // Opt-in card animations. The toggle shows only when the wizard passes a setter.
  animations?: boolean
  setAnimations?: (value: boolean) => void
  onReplayAnimations?: () => void
}

// Store-agnostic: reused by both the Profile wizard (useWizardStore) and the
// Repository wizard (useRepositoryWizardStore) — each passes its own slice down.
export function StyleConfiguration({
  style,
  size,
  theme,
  hideTerminalEmojis,
  hideTerminalHeader,
  fontFamily,
  terminalHeaderText,
  customCss,
  customThemeColors,
  colorMode,
  setStyle,
  setSize,
  setTheme,
  setHideTerminalEmojis,
  setHideTerminalHeader,
  setFontFamily,
  setColorMode,
  setTerminalHeaderText,
  setCustomCss,
  setCustomThemeColor,
  resetCustomThemeColors,
  animations = false,
  setAnimations,
  onReplayAnimations,
}: StyleConfigurationProps) {
  const t = useTranslations("wizard.style")
  const [showCustomCss, setShowCustomCss] = useState(() => customCss.trim().length > 0)
  // Saved CSS that arrives after mount (an editor still loading) opens the section too.
  useEffect(() => {
    if (customCss.trim()) setShowCustomCss(true)
  }, [customCss])

  // Local state for debounce of color pickers
  const [localColors, setLocalColors] = useState<Record<string, string>>(customThemeColors)
  const debounceTimersRef = React.useRef<Record<string, NodeJS.Timeout>>({})

  // Sync with store when changed externally
  useEffect(() => {
    setLocalColors(customThemeColors)
  }, [customThemeColors])

  // What the card draws for a variable its author has not picked
  const getDefaultColor = (variable: string): string => customThemeBase[variable] || "#000000"

  // Debounce to update theme color
  const handleColorChange = useCallback(
    (variable: string, value: string) => {
      // Update visual immediately
      setLocalColors((prev) => ({ ...prev, [variable]: value }))

      // Clear previous timer
      if (debounceTimersRef.current[variable]) {
        clearTimeout(debounceTimersRef.current[variable])
      }

      // Debounce only to update store
      debounceTimersRef.current[variable] = setTimeout(() => {
        setCustomThemeColor(variable, value)
        delete debounceTimersRef.current[variable]
      }, 500)
    },
    [setCustomThemeColor]
  )

  // Cleanup
  useEffect(() => {
    return () => {
      Object.values(debounceTimersRef.current).forEach((timer) => {
        if (timer) clearTimeout(timer)
      })
    }
  }, [])

  const themes =
    style === "default"
      ? ["default", "purple", "pink", "cyan", "orange", "blue", "green", "red", "custom"]
      : ["default", "dracula", "monokai"]

  // The swatch is the highlight color the theme applies to the card (titles, icons),
  // read from the theme itself. It used to be a hand-kept list that drifted: Default
  // showed the brand's violet-to-cyan gradient while its cards came out orange
  // (#FF7A3D), and the terminal Default showed the same gradient for a blue card.
  // "custom" keeps the rainbow: it stands for "pick your own".
  const CUSTOM_SWATCH = "conic-gradient(#ef4444,#f97316,#10b981,#06b6d4,#8b5cf6,#ec4899,#ef4444)"
  const themeSwatch = (name: string): string | undefined =>
    name === "custom"
      ? CUSTOM_SWATCH
      : style === "terminal"
        ? terminalThemes[name]?.["--terminal-color-highlight"]
        : themesFromPlugins[name]?.["--default-color-highlight"]

  return (
    <div className="mx-auto max-w-[720px] space-y-7 p-4 lg:p-5">
      <Choice
        name="style"
        title={t("title")}
        value={style}
        onChange={setStyle}
        options={[
          { id: "default", label: t("options.default"), picture: <StylePicture terminal={false} /> },
          { id: "terminal", label: t("options.terminal"), picture: <StylePicture terminal /> },
        ]}
      />

      <Choice
        name="size"
        title={t("size")}
        note={t("sizeDescription")}
        value={size}
        onChange={setSize}
        options={[
          { id: "half", label: t("options.halfWidth"), detail: "415 px", picture: <SizePicture full={false} /> },
          { id: "full", label: t("options.fullWidth"), detail: "830 px", picture: <SizePicture full /> },
        ]}
      />

      <section>
        <h3 className={HEADING}>{t("theme")}</h3>
        <div role="group" aria-label={t("theme")} className="mt-2.5 flex flex-wrap gap-2">
          {themes.map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={theme === name}
              onClick={() => setTheme(name)}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-xl border-2 bg-card px-3 text-[15px] font-bold capitalize transition-colors",
                theme === name ? "border-foreground shadow-ledge-sm" : "border-border hover:border-foreground"
              )}
            >
              <span
                aria-hidden
                className="h-5 w-5 flex-none rounded-full border-2 border-foreground"
                style={{ background: themeSwatch(name) }}
              />
              {name}
            </button>
          ))}
        </div>
      </section>

      {/* Custom Theme Colors */}
      {theme === "custom" && style === "default" && (
        <section>
          <div className="flex min-h-11 items-center justify-between gap-2">
            <h3 className={HEADING}>{t("customColors")}</h3>
            <Button type="button" variant="outline" size="sm" onClick={resetCustomThemeColors}>
              <RotateCcw aria-hidden />
              {t("reset")}
            </Button>
          </div>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {DEFAULT_THEME_VARIABLES.filter((v) => v !== "--default-color-raw").map((variable) => {
              const defaultValue = getDefaultColor(variable)
              const currentValue = localColors[variable] || defaultValue
              const label = DEFAULT_THEME_VARIABLE_LABELS[variable]
              return (
                <div key={variable} className="space-y-1">
                  <Label htmlFor={`color-${variable}`} className="text-[14px] font-bold">
                    {label}
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={label}
                      value={currentValue}
                      onChange={(e) => handleColorChange(variable, e.target.value)}
                      className="h-11 w-12 flex-none cursor-pointer rounded-xl border-2 border-foreground bg-card p-1"
                    />
                    <Input
                      id={`color-${variable}`}
                      type="text"
                      value={currentValue}
                      onChange={(e) => handleColorChange(variable, e.target.value)}
                      placeholder={defaultValue}
                      className="font-mono"
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Color mode: "auto" ships a light and a dark palette in one SVG */}
      <Choice
        name="color-mode"
        title={t("colorMode")}
        note={t("colorModeDescription")}
        value={colorMode}
        onChange={setColorMode}
        options={[
          { id: "fixed", label: t("colorModeFixed") },
          { id: "auto", label: t("colorModeAuto") },
        ]}
      >
        {colorMode === "auto" && theme === "custom" && style === "default" && (
          <p className={NOTE}>{t("colorModeCustomNote")}</p>
        )}
      </Choice>

      <section>
        <Label htmlFor="card-font" className={HEADING}>
          {t("font")}
        </Label>
        <Select value={fontFamily} onValueChange={setFontFamily}>
          <SelectTrigger id="card-font" className="mt-2.5 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="poppins">Poppins</SelectItem>
            <SelectItem value="system">System</SelectItem>
            <SelectItem value="serif">Serif</SelectItem>
            <SelectItem value="mono">Mono</SelectItem>
          </SelectContent>
        </Select>
      </section>

      {/* Animations: both styles */}
      {setAnimations && (
        <section>
          <Toggle
            id="card-animations"
            label={t("animations")}
            note={t("animationsDescription")}
            checked={animations}
            onChange={setAnimations}
            heading
          />
          {animations && onReplayAnimations && (
            <Button type="button" variant="outline" size="sm" onClick={onReplayAnimations} className="mt-2">
              <Play aria-hidden />
              {t("animationsReplay")}
            </Button>
          )}
        </section>
      )}

      {/* Terminal Options */}
      {style === "terminal" && (
        <section className="space-y-4">
          <h3 className={HEADING}>{t("terminalOptions")}</h3>
          <Toggle
            id="hide-emojis"
            label={t("hideEmojis")}
            note={t("hideEmojisDescription")}
            checked={hideTerminalEmojis}
            onChange={setHideTerminalEmojis}
          />
          <Toggle
            id="hide-header"
            label={t("hideHeader")}
            note={t("hideHeaderDescription")}
            checked={hideTerminalHeader}
            onChange={setHideTerminalHeader}
          />
          <div className="space-y-1.5">
            <Label htmlFor="terminal-header-text" className="text-[15px] font-bold">
              {t("terminalHeaderText")}
            </Label>
            <Input
              id="terminal-header-text"
              type="text"
              value={terminalHeaderText}
              onChange={(e) => setTerminalHeaderText(e.target.value)}
              placeholder="weeb@profile:~"
              className="font-mono"
            />
            <p className={NOTE}>{t("terminalHeaderTextDescription")}</p>
          </div>
        </section>
      )}

      {/* Closed until asked for: a feature for a few that took most of the tab. */}
      <section>
        <button
          type="button"
          onClick={() => setShowCustomCss((open) => !open)}
          aria-expanded={showCustomCss}
          className="flex min-h-11 w-full items-center justify-between gap-2 text-left"
        >
          <span className={HEADING}>{t("customCss")}</span>
          <span className="flex items-center gap-1 text-[14px] font-bold text-link">
            {showCustomCss ? t("customCssHide") : t("customCssShow")}
            <ChevronDown className={cn("h-4 w-4 transition-transform", showCustomCss && "rotate-180")} aria-hidden />
          </span>
        </button>
        <p className={NOTE}>{t("customCssDescription")}</p>
        {showCustomCss && (
          <Textarea
            aria-label={t("customCss")}
            value={customCss}
            onChange={(e) => setCustomCss(e.target.value)}
            placeholder={t("customCssPlaceholder")}
            spellCheck={false}
            className="mt-2 min-h-[220px] w-full font-mono text-[14px] leading-relaxed"
          />
        )}
      </section>
    </div>
  )
}

const HEADING = "text-[15px] font-extrabold text-foreground"
const NOTE = "text-[14px] leading-snug text-muted-foreground"

interface ChoiceProps<T extends string> {
  name: string
  title: string
  note?: string
  value: T
  options: { id: T; label: string; detail?: string; picture?: ReactNode }[]
  onChange: (value: T) => void
  children?: ReactNode
}

/** One of two: a pair of tiles, with a drawing of what each does to the card when it helps. */
function Choice<T extends string>({ name, title, note, value, options, onChange, children }: ChoiceProps<T>) {
  return (
    <fieldset>
      <legend className={HEADING}>{title}</legend>
      {note && <p className={cn(NOTE, "mt-0.5")}>{note}</p>}
      <div className="mt-2.5 grid grid-cols-2 gap-3">
        {options.map((option) => (
          <label
            key={option.id}
            className={cn(
              "relative flex min-h-11 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-card p-2.5 text-center has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-link",
              value === option.id ? "border-foreground shadow-ledge-sm" : "border-border hover:border-foreground"
            )}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === option.id}
              onChange={() => onChange(option.id)}
            />
            {option.picture}
            <span className="flex items-center gap-1.5 text-[15px] font-bold first-letter:uppercase">
              {value === option.id && (
                <span
                  aria-hidden
                  className="flex h-5 w-5 items-center justify-center rounded-md bg-cyan-400 text-[#14142b]"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              )}
              {option.label}
              {option.detail && (
                <span className="font-mono text-[13px] font-medium text-muted-foreground">{option.detail}</span>
              )}
            </span>
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  )
}

/** The two looks of a card: a titled list of bars, or lines typed after a prompt. */
function StylePicture({ terminal }: { terminal: boolean }) {
  return terminal ? (
    <svg viewBox="0 0 120 56" aria-hidden className="h-14 w-full max-w-[150px]">
      <rect x="1" y="1" width="118" height="54" rx="8" fill="#0d1420" stroke="hsl(var(--line))" strokeWidth="2" />
      <circle cx="12" cy="11" r="2.5" fill="#f472b6" />
      <circle cx="20" cy="11" r="2.5" fill="#fbbf24" />
      <circle cx="28" cy="11" r="2.5" fill="#22d3ee" />
      <text x="10" y="29" fontSize="10" fontFamily="monospace" fill="#22d3ee">
        $
      </text>
      <path d="M20 26h38M12 37h66M12 46h48" stroke="#8fa3bd" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 120 56" aria-hidden className="h-14 w-full max-w-[150px]">
      <rect
        x="1"
        y="1"
        width="118"
        height="54"
        rx="8"
        fill="hsl(var(--paper))"
        stroke="hsl(var(--line))"
        strokeWidth="2"
      />
      <path d="M12 13h34" stroke="#14142b" strokeWidth="4" strokeLinecap="round" />
      <path d="M12 26h96M12 36h96M12 46h96" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
      <path d="M12 26h70M12 36h46M12 46h26" stroke="#ff7a3d" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

/** How much of the README's width the card takes. */
function SizePicture({ full }: { full: boolean }) {
  return (
    <svg viewBox="0 0 120 40" aria-hidden className="h-10 w-full max-w-[150px]">
      <rect x="1" y="1" width="118" height="38" rx="6" fill="none" stroke="hsl(var(--border))" strokeWidth="2" />
      <rect
        x="7"
        y="8"
        width={full ? 106 : 50}
        height="24"
        rx="5"
        fill="#22d3ee"
        stroke="hsl(var(--line))"
        strokeWidth="2"
      />
    </svg>
  )
}

function Toggle({
  id,
  label,
  note,
  checked,
  onChange,
  heading,
}: {
  id: string
  label: string
  note: string
  checked: boolean
  onChange: (value: boolean) => void
  heading?: boolean
}) {
  return (
    <div className="flex min-h-11 items-start justify-between gap-4">
      <div className="min-w-0 space-y-0.5">
        <Label htmlFor={id} className={cn("cursor-pointer", heading ? HEADING : "text-[15px] font-bold")}>
          {label}
        </Label>
        <p className={NOTE}>{note}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

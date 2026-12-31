"use client"

import { useId, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { LoaderCircle, Paintbrush, TriangleAlert, X } from "lucide-react"
import type { CustomOptions } from "@weeb/weeb-plugins/custom"
import {
  drawingStyleOf,
  editorSite,
  siteDrawing,
  siteNeeds,
  websiteItems,
  websitesDrawings,
  websiteValues,
} from "@weeb/weeb-plugins/plugins/websites/drawings"
import { cardOptions, normalizeUrl, pictureChoice, type SitePage } from "@weeb/weeb-plugins/plugins/websites/items"
import { BUTTON_SECONDARY_SM } from "@/components/landing/sticker"
import { useTranslations } from "@/i18n/use-translations"
import { drawingProblem } from "@/lib/custom/drawing-problem"
import { languageName } from "@/lib/custom/language-name"
import { siteRequest } from "@/lib/custom/site-request"
import { loadSitePages, useSitePage } from "@/stores/site-pages-store"
import { useThemeStore } from "@/stores/theme-store"
import { useWizardBootstrapStore } from "@/stores/wizard-bootstrap-store"
import { CustomPanel, type PanelDesign } from "./CustomPanel"
import { useDrawingFonts, useDrawingPicture } from "./useDrawingPicture"
import { useDrawingTheme } from "./useDrawingTheme"

/** A button's drawing is at most this tall. */
const PILL_HEIGHT = 80

const NO_PAGE: SitePage = {}

const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

/** An invented site that has everything a drawing can read: the names, and what each one holds. */
const SAMPLE = {
  ...websiteValues({
    title: "My Portfolio",
    description: "Personal site built with Astro",
    domain: "my-portfolio.dev",
    url: "https://my-portfolio.dev/",
    color: "#5b5bd6",
    icon: PIXEL,
    thumbnail: PIXEL,
    favicon: null,
  }),
  letter: "M",
}

type Item = Record<string, unknown>

interface SiteDrawingProps {
  /** Which card the sites are of. */
  card: string
  /** A site with an address. */
  item: Item
  index: number
  /** Every site of the card, to try the pages again. */
  items: Parameters<typeof loadSitePages>[0]
  /** The section's options: the style and the switches. */
  config: Record<string, unknown>
  change: (patch: Item) => void
}

/** The drawing of one site on top of its fields, and the panel that changes it. */
export function SiteDrawing({ card, item, index, items, config, change }: SiteDrawingProps) {
  const t = useTranslations("wizard.custom")
  const { i18n } = useTranslation()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)
  const theme = useDrawingTheme(useThemeStore((state) => state.resolvedTheme))
  const fonts = useDrawingFonts()

  const url = normalizeUrl(item.url)!
  const address = url.toString()
  const state = useSitePage(address)
  // Before that no page is asked for, and after it only the ones of a section on the card
  const started = useWizardBootstrapStore((store) => store.initialized)
  const style = drawingStyleOf(config.websites_variant) ?? "banner"
  const scope = `c_websites_${index}`

  const options: CustomOptions = {
    custom_design: item.custom_design as CustomOptions["custom_design"],
    custom_svg: item.custom_svg as CustomOptions["custom_svg"],
    custom_svg_narrow: item.custom_svg_narrow as CustomOptions["custom_svg_narrow"],
    custom_fields: item.custom_fields as CustomOptions["custom_fields"],
    custom_own_fields: item.custom_own_fields as CustomOptions["custom_own_fields"],
  }
  // As the card draws the site: typed over what the page says over the domain
  const switches = JSON.stringify(cardOptions(config as Parameters<typeof cardOptions>[0]))
  const values = useMemo(
    () => websiteValues(editorSite(new URL(address), item as never, state?.page ?? NO_PAGE, JSON.parse(switches)).site),
    [address, item, state?.page, switches]
  )
  const { text, fields } = siteDrawing(options, style)
  const { src, height, error } = useDrawingPicture({ text, fields, values, theme, scope, fonts })

  const { banner, pill } = websitesDrawings.designs
  const designs: PanelDesign[] = (style === "pill" ? [...pill, ...banner] : [...banner, ...pill]).map((design) => ({
    id: design.id,
    name: t(`sites.designs.${design.id}`),
    picture: design.half,
    code: design.half,
  }))
  const design = [...banner, ...pill].find((each) => each.half === text)
  // What the site shows now: the style of its design, or what the person's drawing looks like
  const kind = design
    ? banner.includes(design)
      ? "banner"
      : "pill"
    : height === undefined
      ? style
      : height <= PILL_HEIGHT
        ? "pill"
        : "banner"

  const screenshot = !error && pictureChoice(item as never).source === "screenshot" && siteNeeds(options, style).image
  const action = open ? t("sites.close") : t("sites.change")

  return (
    <div className="space-y-2">
      {error ? (
        <p className="break-words text-[14px] font-bold leading-snug text-destructive">
          {drawingProblem(error, t).text}
        </p>
      ) : (
        <img src={src} alt="" draggable={false} className="block h-auto max-w-full" />
      )}
      {screenshot && <p className="text-[13px] leading-snug text-muted-foreground">{t("sites.screenshot")}</p>}

      <div className={state && state.status !== "ready" ? "flex flex-wrap items-center gap-x-3 gap-y-2" : "sr-only"}>
        <p role="status" className="flex items-center gap-2 text-[14px] font-bold leading-snug">
          {state?.status === "loading" && (
            <>
              <LoaderCircle aria-hidden className="h-4 w-4 flex-none animate-spin" />
              {t("sites.loading")}
            </>
          )}
          {state?.status === "failed" && (
            <>
              <TriangleAlert aria-hidden className="h-4 w-4 flex-none" />
              {t("sites.failed")}
            </>
          )}
        </p>
        {state?.status === "failed" && (
          <button type="button" onClick={() => loadSitePages(items, { again: true })} className={BUTTON_SECONDARY_SM}>
            {t("whose.again")}
          </button>
        )}
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={t("sites.changeOf", { action, site: String(values.title) })}
        onClick={() => {
          setOpen((was) => !was)
          setOpened(true)
        }}
        className={BUTTON_SECONDARY_SM}
      >
        {open ? <X aria-hidden className="h-4 w-4" /> : <Paintbrush aria-hidden className="h-4 w-4" />}
        {action}
      </button>
      <div id={id} hidden={!open}>
        {/* Closed, it still knows what was set in each design */}
        {opened && (
          <div className="border-b-2 border-border pb-5 pt-2">
            <CustomPanel
              pluginName="Websites"
              designs={designs}
              items={websiteItems}
              sample={SAMPLE}
              values={values}
              pictureValues={values}
              real={state?.status === "ready"}
              loading={state ? state.status === "loading" : !started}
              options={options}
              onChange={(next) => change({ ...next })}
              idea={t(`ask.ideas.${kind}`)}
              request={(idea) => siteRequest({ kind, values, idea, language: languageName(i18n.language) })}
              scope={scope}
              memory={`${card}:websites:${address}`}
              phone
              theme={theme}
            />
          </div>
        )}
      </div>
    </div>
  )
}

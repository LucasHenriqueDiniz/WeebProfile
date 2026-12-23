"use client"

import type { PluginCategory } from "@weeb/weeb-plugins/plugins/metadata"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { SECTION_PREVIEWS } from "@/lib/config/section-previews"
import { getPluginIcon } from "@/lib/plugin-icons"
import { pluginMeta } from "@/lib/plugins/use-plugin-text"
import { useTemplateDescription } from "@/lib/templates/template-description"
import { templatePlugins } from "@/lib/templates/template-view"
import { cn } from "@/lib/utils"
import type { Template } from "@/types/template"
import { CHIP } from "./sticker"

const FOIL: Record<PluginCategory, string> = {
  coding: "fill-violet-300",
  music: "fill-pink-300",
  anime: "fill-cyan-300",
  gaming: "fill-emerald-300",
  profile: "fill-sky-300",
  fitness: "fill-orange-300",
  languages: "fill-lime-300",
  repository: "fill-amber-300",
}

// The pack, in the units of its drawings: stretched to the width it has, with even outlines.
const WIDTH = 340
const TEAR = 52
const HEIGHT = 380
/** An edge of teeth, going right or back. */
const teeth = (y: number, size: number, count: number, back = false) =>
  Array.from({ length: count * 2 + 1 }, (_, i) => {
    const x = (WIDTH / (count * 2)) * (back ? count * 2 - i : i)
    return `L${x.toFixed(1)} ${i % 2 ? y - size : y}`
  }).join("")
const outline = (path: string) => `M${path.slice(1)}Z`
const STRIP = outline(teeth(13, 11, 17) + teeth(TEAR, 7, 9, true))
const BODY = outline(teeth(7, 7, 9) + `L${WIDTH} ${HEIGHT - TEAR}L0 ${HEIGHT - TEAR}`)
/** The bottom seal, over the foil that slides behind it. */
const SEAL = 30
const FOOT = `M0 0L0 ${SEAL - 2}${teeth(SEAL - 2, 11, 17)}L${WIDTH} 0`

// Where each sticker ends up over the open pack, and in which order they come out.
const FAN = [
  "translate(-13%, -2px) rotate(-8deg)",
  "translate(13%, 6px) rotate(7deg)",
  "translate(0, -34px) rotate(-1.5deg)",
]

interface Sticker {
  plugin: string
  section: string
}

/** The sections of a template that have a picture in its style, three at most. */
function stickersOf(template: Template): Sticker[] {
  return templatePlugins(template)
    .flatMap(({ id, sections }) => {
      const known = Object.keys(SECTION_PREVIEWS[id] ?? {})
      return (sections.length > 0 ? sections : known.slice(0, 1)).map((section) => ({ plugin: id, section }))
    })
    .filter(({ plugin, section }) => SECTION_PREVIEWS[plugin]?.[section]?.[template.style])
    .slice(0, FAN.length)
}

/**
 * A template as a pack of stickers. Open, its top is torn off, the foil slides down and the
 * sections in it come out: they are the pictures of what the template puts on the card.
 */
export function TemplatePack({ template, href, open }: { template: Template; href?: string; open: boolean }) {
  const t = useTranslations("landing.templates")
  const describe = useTemplateDescription()
  const plugins = templatePlugins(template)
  const count = plugins.reduce((total, { sections }) => total + sections.length, 0)
  const stickers = stickersOf(template)
  const foil = FOIL[pluginMeta(plugins[0]?.id ?? "")?.category ?? "coding"]
  const move = "transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.3,1.35,0.5,1)]"

  return (
    <Link href={href ?? `/templates/${template.id}`} className="group flex h-full flex-col rounded-[20px]">
      <div aria-hidden className="relative mx-auto h-[380px] w-full max-w-[340px]">
        {/* What slides under the bottom seal is cut there; the stickers can come out above. */}
        <div className="absolute inset-x-[-40px] bottom-4 top-[-60px] overflow-hidden px-10 pt-[60px]">
          <div className="relative h-full">
            {stickers.map(({ plugin, section }, index) => (
              <div
                key={`${plugin}/${section}`}
                className={cn("absolute inset-x-[10%] top-9", move)}
                style={{
                  transform: open ? FAN[stickers.length === 1 ? 2 : index] : "translateY(110px) scale(0.9)",
                  transitionDelay: open ? `${120 + index * 90}ms` : "0ms",
                  opacity: open ? 1 : 0,
                }}
              >
                <div
                  className={cn(
                    "max-h-[190px] overflow-hidden rounded-2xl border-2 border-foreground outline outline-[5px] outline-white",
                    // The terminal's page is part of its picture.
                    template.style === "terminal" ? "bg-[#0d1117]" : "bg-paper p-2.5"
                  )}
                >
                  <img
                    src={`/previews/${plugin}/${template.style}/${section}.svg`}
                    alt=""
                    loading="lazy"
                    className="block w-full"
                  />
                </div>
              </div>
            ))}

            <div
              className={cn("absolute inset-x-0", move)}
              style={{ top: TEAR - 7, height: HEIGHT - TEAR, transform: open ? "translateY(136px)" : undefined }}
            >
              <svg
                viewBox={`0 0 ${WIDTH} ${HEIGHT - TEAR}`}
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full overflow-visible"
              >
                <path
                  d={BODY}
                  className={cn(foil, "stroke-foreground")}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div
                className={cn("relative flex h-full flex-col items-center px-6 pt-7 text-center text-[#14142b]", move)}
                style={{ transform: open ? undefined : "translateY(44px)" }}
              >
                <p className="font-display text-[23px] leading-[1.1]">{template.name}</p>
                <p className="mt-1.5 text-[15px] font-bold">
                  {t("stickers", { count })} · {t(`style.${template.style}`, { defaultValue: template.style })}
                </p>
                <div className="mt-3.5 flex gap-2.5">
                  {plugins.slice(0, 3).map(({ id }) => {
                    const Icon = getPluginIcon(id)
                    return (
                      <span
                        key={id}
                        className="flex h-[58px] w-[58px] items-center justify-center rounded-[18px] border-2 border-[#14142b] bg-white"
                      >
                        {Icon ? <Icon className="h-7 w-7" /> : null}
                      </span>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${WIDTH} ${SEAL}`}
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 w-full overflow-visible"
          style={{ height: SEAL }}
        >
          <path
            d={FOOT}
            className={cn(foil, "stroke-foreground")}
            strokeWidth={2}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M0 0H${WIDTH}`}
            className="stroke-[#14142b]/30"
            strokeWidth={2}
            strokeDasharray="2 7"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <svg
          viewBox={`0 0 ${WIDTH} ${TEAR + 2}`}
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-0 w-full overflow-visible transition-[transform,opacity] duration-500 ease-out"
          style={{
            height: TEAR + 2,
            transformOrigin: "100% 100%",
            transform: open ? "translate(26px, -58px) rotate(16deg)" : undefined,
            opacity: open ? 0 : 1,
          }}
        >
          <path
            d={STRIP}
            className={cn(foil, "stroke-foreground")}
            strokeWidth={2}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M0 30H${WIDTH}`}
            className="stroke-[#14142b]/30"
            strokeWidth={2}
            strokeDasharray="2 7"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <h3 className="sr-only">{template.name}</h3>
      <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">{describe(template)}</p>
      <p className="mt-3 flex flex-wrap gap-1.5">
        {plugins.map(({ id }) => {
          const Icon = getPluginIcon(id)
          return (
            <span key={id} className={CHIP}>
              {Icon ? <Icon className="h-3 w-3" aria-hidden /> : null}
              {pluginMeta(id)?.displayName ?? id}
            </span>
          )
        })}
      </p>
      <span className="mt-auto pt-3 text-[16px] font-extrabold underline decoration-2 underline-offset-4">
        {t("open")}
      </span>
    </Link>
  )
}

/** A closed pack without a name, while the list loads. */
export function TemplatePackSkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="mx-auto block h-[380px] w-full max-w-[340px]"
      >
        <path d={outline(teeth(13, 11, 17) + teeth(HEIGHT - 2, 11, 17, true))} className="fill-muted" />
      </svg>
      <div className="mt-5 h-4 w-11/12 rounded bg-muted" />
      <div className="mt-2.5 h-4 w-3/5 rounded bg-muted/70" />
    </div>
  )
}

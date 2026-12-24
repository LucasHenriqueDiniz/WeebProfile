import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import type { Template } from "@/types/template"
import { TemplatePack, TemplatePackSkeleton } from "./TemplatePack"

interface TemplatePacksProps {
  templates: Template[]
  /** The list is on its way: as many closed packs as a row takes. */
  waiting?: boolean
  /** Where they all lead, instead of each to its own page. */
  href?: string
  /** On a phone: one row to swipe, or one under the other. */
  phone: "row" | "column"
}

/**
 * Templates as packs of stickers. One is open at a time, so that a closed one next to it says
 * there is something to open: the one under the pointer or, on a touch screen, the one in the
 * middle of it. With reduced motion all of them are open.
 */
export function TemplatePacks({ templates, waiting = false, href, phone }: TemplatePacksProps) {
  const list = useRef<HTMLUListElement>(null)
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  const [open, setOpen] = useState<number | null>(null)
  const names = templates.map(({ id }) => id).join()

  useEffect(() => {
    if (still || waiting || !list.current) return
    const packs = [...list.current.children]
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries.find((entry) => entry.isIntersecting)
        // On a wide screen the row comes in together: the first opens, and the pointer takes over.
        if (seen) setOpen((now) => (window.innerWidth < 768 || now === null ? packs.indexOf(seen.target) : now))
      },
      { threshold: 0.7 }
    )
    packs.forEach((pack) => observer.observe(pack))
    return () => observer.disconnect()
  }, [still, waiting, names])

  const item = phone === "row" ? "w-[82%] max-w-[340px] flex-none snap-center md:w-auto md:max-w-none" : undefined
  return (
    // The room above is for the stickers of the open pack, which come out over its top.
    <ul
      ref={list}
      aria-busy={waiting}
      className={cn(
        "pt-11",
        phone === "row"
          ? "scrollbar-hide -mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 max-md:pb-3 sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-x-8 md:overflow-visible md:px-0"
          : // The open pack is wider than its place: what passes the edge of the screen is cut, not scrolled to.
            "-mx-4 grid gap-x-8 gap-y-20 overflow-x-clip px-4 sm:-mx-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-3"
      )}
    >
      {waiting
        ? Array.from({ length: 3 }, (_, index) => (
            <li key={index} className={item}>
              <TemplatePackSkeleton />
            </li>
          ))
        : templates.map((template, index) => (
            <li
              key={template.id}
              className={item}
              onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(index)}
              onFocus={() => setOpen(index)}
            >
              <TemplatePack template={template} href={href} open={still || open === index} />
            </li>
          ))}
    </ul>
  )
}

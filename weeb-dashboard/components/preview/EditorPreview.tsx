"use client"

import type { ComponentProps } from "react"
import { alongside, Later } from "@/components/loading/Later"
import { usePersonValues } from "@/stores/drawing-values-store"
import { useSitePages } from "@/stores/site-pages-store"
import type { PreviewRenderer } from "./PreviewRenderer"
import { PreviewWaiting } from "./PreviewWaiting"

/** On a good connection the code is there by then, and the two come in together. On a slow one it takes seconds. */
const HOLD_MS = 500

const Renderer = alongside(import("./PreviewRenderer").then((module) => module.PreviewRenderer))

/**
 * The preview inside the editors. What draws a card (the code of every plugin) weighs more than
 * the editor around it, so the editor does not wait for it: on a slow connection the card can be
 * edited, and saved, while its preview is on the way.
 */
export function EditorPreview(props: ComponentProps<typeof PreviewRenderer>) {
  const previewValues = usePersonValues()
  const previewSites = useSitePages()
  return (
    <Later
      waiting={<PreviewWaiting width={props.size === "half" ? 415 : 830} hold={HOLD_MS} />}
      className={`px-6 py-14 text-center text-[17px] ${props.colorVariant === "dark" ? "text-[#e6edf3]" : "text-[#1f2328]"}`}
    >
      <Renderer {...props} previewValues={previewValues} previewSites={previewSites} />
    </Later>
  )
}

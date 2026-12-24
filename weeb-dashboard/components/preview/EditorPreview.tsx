"use client"

import { Component, lazy, Suspense, type ComponentProps, type ReactNode } from "react"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"
import type { PreviewRenderer } from "./PreviewRenderer"
import { PreviewWaiting } from "./PreviewWaiting"

// Asked for along with the editor, and not when the editor first draws.
const code = import("./PreviewRenderer")
// A failure is told where the preview would be, below.
code.catch(() => undefined)

const Renderer = lazy(() => code.then((module) => ({ default: module.PreviewRenderer })))

/**
 * The preview inside the editors. What draws a card (the code of every plugin) weighs more than
 * the editor around it, so the editor does not wait for it: on a slow connection the card can be
 * edited, and saved, while its preview is on the way or if it never arrives.
 */
export function EditorPreview(props: ComponentProps<typeof PreviewRenderer>) {
  return (
    <PreviewBoundary page={props.colorVariant}>
      <Suspense fallback={<PreviewWaiting width={props.size === "half" ? 415 : 830} />}>
        <Renderer {...props} />
      </Suspense>
    </PreviewBoundary>
  )
}

interface PreviewBoundaryProps {
  /** The GitHub page behind the card. */
  page?: "light" | "dark"
  children: ReactNode
}

class PreviewBoundary extends Component<PreviewBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <PreviewFailed page={this.props.page} /> : this.props.children
  }
}

function PreviewFailed({ page }: Pick<PreviewBoundaryProps, "page">) {
  const t = useTranslations("wizard.preview")
  return (
    <p
      role="alert"
      className={cn(
        "px-6 py-14 text-center text-[17px] leading-snug",
        page === "dark" ? "text-[#e6edf3]" : "text-[#1f2328]"
      )}
    >
      {t("failed")}
    </p>
  )
}

/** Why a drawing cannot be drawn, in the reader's words. */
import { DrawingError } from "@weeb/weeb-plugins/custom"

export interface DrawingProblem {
  /** With the line, when there is one. */
  text: string
  line?: number
  /** In English and without the line, for the AI that wrote the drawing. */
  reason: string
}

type Translate = (key: string, params?: Record<string, unknown>) => string

/** `t`: of `wizard.custom`. */
export function drawingProblem(error: unknown, t: Translate): DrawingProblem {
  if (!(error instanceof DrawingError)) {
    const reason = error instanceof Error ? error.message : String(error)
    return { text: reason, reason }
  }
  const { code, line, detail, reason } = error
  const message = t(`errors.${code}`, { detail: detail ?? "" })
  return { text: line === undefined ? message : t("errors.line", { line, message }), line, reason }
}

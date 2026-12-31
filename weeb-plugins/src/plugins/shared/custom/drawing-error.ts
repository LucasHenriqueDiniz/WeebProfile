export type DrawingErrorCode =
  | "not_svg"
  | "no_viewbox"
  | "too_tall"
  | "bad_tag"
  | "unclosed_tag"
  | "unopened_tag"
  | "unclosed_block"
  | "unopened_block"
  | "bad_expression"
  | "bad_limit"
  | "too_long"
  | "too_deep"
  | "too_many_fields"
  | "too_many_repeats"
  | "too_many_shapes"
  | "too_large"
  | "unknown_design"

const MESSAGES: Record<DrawingErrorCode, (detail: string) => string> = {
  not_svg: () => "the drawing must start with <svg>",
  no_viewbox: () => '<svg> needs a viewBox, like viewBox="0 0 415 200"',
  too_tall: () => "the drawing is more than 5 times as tall as it is wide",
  bad_tag: (detail) => `cannot read the tag ${detail}`,
  unclosed_tag: (detail) => `${detail} is never closed`,
  unopened_tag: (detail) => `${detail} closes nothing`,
  unclosed_block: (detail) => `${detail} is never closed`,
  unopened_block: (detail) => `${detail} closes nothing`,
  bad_expression: (detail) => `cannot read ${detail}`,
  bad_limit: (detail) => `the limit in ${detail} is not a number of 0 or more`,
  too_long: () => "the drawing has too many characters",
  too_deep: () => "tags or blocks are nested too deep",
  too_many_fields: () => "the drawing declares too many fields",
  too_many_repeats: () => "the drawing repeats too many times",
  too_many_shapes: () => "the drawing has too many shapes to paint",
  too_large: () => "the drawing grows too large with the data",
  unknown_design: (detail) => `there is no design called "${detail}"`,
}

const MAX_DETAIL = 60

export class DrawingError extends Error {
  readonly code: DrawingErrorCode
  /** In the text the author wrote, 1-based. */
  readonly line?: number
  readonly detail?: string
  /** The message without where it is, for whoever says the line in another way. */
  readonly reason: string

  constructor(code: DrawingErrorCode, at: { line?: number; detail?: string } = {}) {
    const detail = at.detail?.slice(0, MAX_DETAIL)
    const where = at.line === undefined ? "" : `, line ${at.line}`
    const reason = MESSAGES[code](detail ?? "")
    super(`Custom drawing${where}: ${reason}`)
    this.name = "DrawingError"
    this.code = code
    this.line = at.line
    this.detail = detail
    this.reason = reason
  }
}

export function lineAt(text: string, offset: number): number {
  let line = 1
  for (let at = text.indexOf("\n"); at >= 0 && at < offset; at = text.indexOf("\n", at + 1)) line++
  return line
}

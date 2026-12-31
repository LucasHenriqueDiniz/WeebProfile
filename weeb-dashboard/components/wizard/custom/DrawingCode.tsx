"use client"

import { useEffect, useId, useLayoutEffect, useMemo, useRef, type ReactNode } from "react"
import { Code2, Copy } from "lucide-react"
import { drawingTags, type DrawingTag } from "@weeb/weeb-plugins/custom"
import { BUTTON_SECONDARY_SM } from "@/components/landing/sticker"
import { useTranslations } from "@/i18n/use-translations"
import type { DrawingProblem } from "@/lib/custom/drawing-problem"
import type { ListVariable, Variable } from "@/lib/custom/variables"
import { cn } from "@/lib/utils"
import { VariableList, type Insert } from "./VariableList"

/** A line to bring the cursor to; `at` tells one request from the next. */
export interface GoTo {
  line: number
  at: number
}

interface DrawingCodeProps {
  open: boolean
  onToggle: () => void
  text: string
  /** The drawing is the gallery's: it can be read, and copied to be changed. */
  copy?: { replaces: boolean; onCopy: () => void }
  onType: (text: string) => void
  onLeave: () => void
  problem?: DrawingProblem
  goTo?: GoTo
  onGoToLine: (line: number) => void
  variables: { single: Variable[]; lists: ListVariable[] }
}

// The same for the two layers, or the colors part from the letters
const LETTERS =
  "m-0 h-full w-full whitespace-pre p-3 font-mono text-base leading-6 tracking-normal [font-variant-ligatures:none] [tab-size:2] md:text-[13px] md:leading-5"

const TONES: Record<DrawingTag["kind"], string> = {
  value: "text-sky-700 dark:text-sky-300",
  block: "text-fuchsia-700 dark:text-fuchsia-300",
  field: "text-amber-700 dark:text-amber-300",
}

function colored(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let done = 0
  for (const { start, end, kind } of drawingTags(text)) {
    out.push(
      text.slice(done, start),
      <span key={start} data-tag={kind} className={TONES[kind]}>
        {text.slice(start, end)}
      </span>
    )
    done = end
  }
  out.push(text.slice(done))
  return out
}

const lineStart = (text: string, line: number): number =>
  text
    .split("\n")
    .slice(0, line - 1)
    .reduce((at, each) => at + each.length + 1, 0)

export function DrawingCode({
  open,
  onToggle,
  text,
  copy,
  onType,
  onLeave,
  problem,
  goTo,
  onGoToLine,
  variables,
}: DrawingCodeProps) {
  const t = useTranslations("wizard.custom")
  const id = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  const under = useRef<HTMLPreElement>(null)
  /** Where the cursor was last; none while the code was never touched. */
  const caret = useRef<[number, number] | undefined>(undefined)
  const nextCaret = useRef<number | undefined>(undefined)
  const copying = useRef(false)
  const spans = useMemo(() => (open ? colored(text) : null), [open, text])

  const follow = () => {
    if (!under.current || !field.current) return
    under.current.scrollTop = field.current.scrollTop
    under.current.scrollLeft = field.current.scrollLeft
  }
  const keepCaret = () => {
    if (field.current) caret.current = [field.current.selectionStart, field.current.selectionEnd]
  }

  const insert: Insert = (piece, inside) => {
    const end = text.lastIndexOf("</svg>")
    const [from, to] = caret.current ?? (end < 0 ? [text.length, text.length] : [end, end])
    const at = Math.min(from, text.length)
    nextCaret.current = at + (inside ?? piece.length)
    onType(text.slice(0, at) + piece + text.slice(Math.min(to, text.length)))
  }

  const putCaret = (at: number) => {
    const area = field.current
    if (!area) return
    area.focus()
    area.setSelectionRange(at, at)
    caret.current = [at, at]
    // Not every browser scrolls to a cursor put by code
    const line = area.value.slice(0, at).split("\n").length - 1
    const height = parseFloat(getComputedStyle(area).lineHeight) || 20
    if (line * height < area.scrollTop || (line + 2) * height > area.scrollTop + area.clientHeight) {
      area.scrollTop = Math.max(0, line * height - area.clientHeight / 2)
    }
    area.scrollLeft = 0
    follow()
  }

  useLayoutEffect(() => {
    if (nextCaret.current !== undefined) {
      putCaret(nextCaret.current)
      nextCaret.current = undefined
    } else follow()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  // The button that copied goes away, and the code is what the person came to change
  useLayoutEffect(() => {
    if (!copying.current || copy) return
    copying.current = false
    putCaret(0)
  })

  useEffect(() => {
    if (!open || !goTo) return
    field.current?.scrollIntoView?.({ block: "center" })
    putCaret(lineStart(text, goTo.line))
    // Only when asked for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goTo, open])

  return (
    <div className="space-y-3">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className={BUTTON_SECONDARY_SM}>
        <Code2 aria-hidden className="h-4 w-4" />
        {open ? t("code.hide") : t("code.show")}
      </button>
      {open && (
        <div id={id} className="space-y-3">
          {copy && (
            <div className="space-y-2">
              <p className="text-[14px] leading-snug">{t("code.galleryNote")}</p>
              <button
                type="button"
                onClick={() => {
                  copying.current = true
                  copy.onCopy()
                }}
                className={cn(BUTTON_SECONDARY_SM, "h-auto min-h-11 whitespace-normal py-1.5 text-left")}
              >
                <Copy aria-hidden className="h-4 w-4 flex-none" />
                {copy.replaces ? t("code.replace") : t("code.copy")}
              </button>
            </div>
          )}
          <div
            className={cn(
              "relative h-[240px] overflow-hidden rounded-xl border-2 bg-card md:h-[320px] focus-within:ring-2 focus-within:ring-ring",
              problem ? "border-destructive" : "border-input"
            )}
          >
            <pre
              ref={under}
              aria-hidden
              className={cn(LETTERS, "pointer-events-none absolute inset-0 overflow-hidden")}
            >
              <code className="inline-block min-w-full pb-8 pr-8 [font:inherit]">
                {spans}
                {"\n"}
              </code>
            </pre>
            <textarea
              ref={field}
              value={text}
              readOnly={!!copy}
              aria-label={t("code.label")}
              aria-invalid={!!problem}
              aria-describedby={problem ? `${id}-problem` : undefined}
              wrap="off"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              onChange={(event) => {
                keepCaret()
                onType(event.target.value)
              }}
              onSelect={keepCaret}
              onBlur={() => {
                keepCaret()
                onLeave()
              }}
              onScroll={follow}
              className={cn(
                LETTERS,
                "absolute inset-0 resize-none overflow-auto bg-transparent text-transparent caret-foreground outline-none"
              )}
            />
          </div>
          {/* Stuck to the foot of the column while it is below it, so it is seen without the page moving.
              A little wider than the code, to cover its focus ring too. */}
          <div
            className={
              problem
                ? "sticky bottom-0 z-10 -mx-1 space-y-2 border-t-2 border-border bg-background px-1 py-2"
                : "sr-only"
            }
          >
            <div id={`${id}-problem`} role="status" className="space-y-1">
              {problem && (
                <>
                  <p className="break-words text-[14px] font-bold leading-snug text-destructive">{problem.text}</p>
                  {!copy && <p className="text-[14px] leading-snug">{t("status.kept")}</p>}
                </>
              )}
            </div>
            {problem?.line !== undefined && (
              <button type="button" onClick={() => onGoToLine(problem.line!)} className={BUTTON_SECONDARY_SM}>
                {t("code.goToLine", { line: problem.line })}
              </button>
            )}
          </div>
          {!copy && <VariableList {...variables} onInsert={insert} />}
        </div>
      )}
    </div>
  )
}

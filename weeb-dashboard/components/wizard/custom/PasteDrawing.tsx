"use client"

import { useId, useState, type ReactNode } from "react"
import { findDrawing } from "@weeb/weeb-plugins/custom"
import { Textarea } from "@/components/ui/textarea"
import { useTranslations } from "@/i18n/use-translations"
import { repairRequest } from "@/lib/custom/ai-request"
import { drawingProblem } from "@/lib/custom/drawing-problem"
import type { TriedDrawing } from "@/lib/custom/try-drawing"
import { CopyRequest } from "./CopyRequest"

type Answer = "empty" | "noDrawing" | { error: unknown }

export function Step({ number, children }: { number: number; children: ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span
        aria-hidden
        className="flex h-7 w-7 flex-none items-center justify-center rounded-lg border-2 border-foreground bg-card text-[14px] font-extrabold"
      >
        {number}
      </span>
      <div className="min-w-0 flex-1 space-y-2">{children}</div>
    </li>
  )
}

/** The step where the AI's answer is pasted: the drawing in it is checked before it is taken. */
export function PasteStep({
  number,
  tryIt,
  onDrawing,
}: {
  number: number
  /** Throws for a drawing that cannot be drawn. */
  tryIt: (text: string) => TriedDrawing
  onDrawing: (drawing: TriedDrawing) => void
}) {
  const t = useTranslations("wizard.custom.ask")
  const tCustom = useTranslations("wizard.custom")
  const [pasted, setPasted] = useState("")
  const [answer, setAnswer] = useState<Answer>("empty")
  const field = useId()

  const read = (text: string) => {
    setPasted(text)
    const found = findDrawing(text)
    if (!found) return setAnswer(text.trim() ? "noDrawing" : "empty")
    let drawing: TriedDrawing
    try {
      drawing = tryIt(found)
    } catch (error) {
      return setAnswer({ error })
    }
    setPasted("")
    setAnswer("empty")
    onDrawing(drawing)
  }

  const problem = typeof answer === "object" ? drawingProblem(answer.error, tCustom) : undefined

  return (
    <Step number={number}>
      <label htmlFor={`${field}-answer`} className="block pt-0.5 text-[14px] font-bold">
        {t("paste")}
      </label>
      <Textarea
        id={`${field}-answer`}
        value={pasted}
        placeholder="<svg …"
        rows={4}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        aria-describedby={`${field}-says`}
        aria-invalid={!!problem}
        onChange={(event) => read(event.target.value)}
        className="font-mono text-base md:text-[13px]"
      />
      <div id={`${field}-says`} role="status" className="space-y-1 empty:hidden">
        {answer === "noDrawing" && <p className="text-[14px] leading-snug">{t("noDrawing")}</p>}
        {problem && (
          <>
            <p className="text-[14px] font-bold leading-snug text-destructive">{t("broken")}</p>
            <p className="break-words text-[14px] leading-snug">{problem.text}</p>
          </>
        )}
      </div>
      {problem && (
        <CopyRequest
          label={t("repair")}
          text={() => repairRequest(problem.reason, problem.line)}
          note={t("repairNote")}
        />
      )}
    </Step>
  )
}

"use client"

import { useId, useState } from "react"
import { Textarea } from "@/components/ui/textarea"
import { useTranslations } from "@/i18n/use-translations"
import type { TriedDrawing } from "@/lib/custom/try-drawing"
import { CopyRequest } from "./CopyRequest"
import { ideas } from "./drafts"
import { PasteStep, Step } from "./PasteDrawing"

/** Three steps to a drawing made by whatever AI the person already uses. */
export function AskAi({
  id,
  hidden,
  memory,
  example,
  request,
  waiting,
  tryIt,
  onDrawing,
}: {
  id: string
  /** It stays there while closed, so that what was typed is not lost. */
  hidden: boolean
  /** Under this the idea and an answer with a mistake are kept for when the panel opens again. */
  memory: string
  /** An idea of the plugin's, asked for when none is typed. */
  example: string
  request: (idea: string) => string
  /** The variables the request names have not arrived. */
  waiting?: boolean
  /** Throws for a drawing that cannot be drawn. */
  tryIt: (text: string) => TriedDrawing
  onDrawing: (drawing: TriedDrawing) => void
}) {
  const t = useTranslations("wizard.custom.ask")
  const [idea, setIdea] = useState(() => ideas.get(memory) ?? "")
  const field = useId()

  return (
    <section
      id={id}
      hidden={hidden}
      aria-labelledby={`${field}-title`}
      className="space-y-4 rounded-2xl border-2 border-dashed border-foreground p-3.5 md:p-4"
    >
      <h3 id={`${field}-title`} className="text-[15px] font-extrabold">
        {t("title")}
      </h3>
      <ol className="space-y-4">
        <Step number={1}>
          <label htmlFor={`${field}-idea`} className="block pt-0.5 text-[14px] font-bold">
            {t("idea")}
          </label>
          <Textarea
            id={`${field}-idea`}
            value={idea}
            placeholder={example}
            maxLength={600}
            rows={3}
            onChange={(event) => {
              setIdea(event.target.value)
              ideas.set(memory, event.target.value)
            }}
          />
        </Step>
        <Step number={2}>
          <CopyRequest
            label={t("copy")}
            text={() => request(idea.trim() || example)}
            note={t("copyNote")}
            waiting={waiting}
          />
        </Step>
        <PasteStep number={3} memory={memory} tryIt={tryIt} onDrawing={onDrawing} />
      </ol>
    </section>
  )
}

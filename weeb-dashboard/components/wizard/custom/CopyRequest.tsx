"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Copy } from "lucide-react"
import { BUTTON_COPY_SM } from "@/components/landing/sticker"
import { Textarea } from "@/components/ui/textarea"
import { useTranslations } from "@/i18n/use-translations"
import { cn } from "@/lib/utils"

/** Copies a text for the AI; when the browser refuses, it is there, selected, to be copied by hand. */
export function CopyRequest({
  label,
  text,
  note,
  waiting,
}: {
  label: string
  text: () => string
  note: string
  /** What the text is made of has not arrived. */
  waiting?: boolean
}) {
  const t = useTranslations("wizard.custom.ask")
  const [copied, setCopied] = useState(false)
  const [byHand, setByHand] = useState<string>()
  const field = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    field.current?.focus()
    field.current?.select()
  }, [byHand])

  const copy = async () => {
    const request = text()
    try {
      await navigator.clipboard.writeText(request)
    } catch {
      setByHand(request)
      return
    }
    setByHand(undefined)
    setCopied(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2600)
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={copy} disabled={waiting} className={cn(BUTTON_COPY_SM, "disabled:opacity-50")}>
        {copied ? <Check aria-hidden className="h-4 w-4" strokeWidth={3} /> : <Copy aria-hidden className="h-4 w-4" />}
        <span aria-live="polite">{copied ? t("copied") : label}</span>
      </button>
      {byHand !== undefined && (
        <label className="block space-y-1.5">
          <span className="block text-[14px] font-bold">{t("copyFailed")}</span>
          <Textarea
            ref={field}
            readOnly
            value={byHand}
            rows={5}
            onFocus={(event) => event.target.select()}
            className="font-mono text-base md:text-[13px]"
          />
        </label>
      )}
      <p className="text-[13px] leading-snug text-muted-foreground">{note}</p>
    </div>
  )
}

"use client"

import type { ReactNode } from "react"
import { CircleCheck, Info, LoaderCircle, TriangleAlert } from "lucide-react"
import { BUTTON_SECONDARY_SM } from "@/components/landing/sticker"
import { useTranslations } from "@/i18n/use-translations"

export type ValuesStatus = "sample" | "loading" | "ready" | "failed"

/** Whose data the drawings show, and what to do when it is not the person's. */
export function WhoseData({
  status,
  problem,
  onFillAccount,
  onRetry,
}: {
  status: ValuesStatus
  /** What the plugin said of it. */
  problem?: ReactNode
  /** Given when something of the account is missing: goes to that field. */
  onFillAccount?: () => void
  onRetry: () => void
}) {
  const t = useTranslations("wizard.custom.whose")
  const key = onFillAccount ? "needAccount" : status
  const Icon = { ready: CircleCheck, loading: LoaderCircle, sample: Info, needAccount: Info, failed: TriangleAlert }[
    key
  ]

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p role="status" className="flex min-w-0 flex-1 basis-56 items-center gap-2 text-[14px] font-bold leading-snug">
          <Icon aria-hidden className={`h-5 w-5 flex-none ${key === "loading" ? "animate-spin" : ""}`} />
          {t(key)}
        </p>
        {onFillAccount ? (
          <button type="button" onClick={onFillAccount} className={BUTTON_SECONDARY_SM}>
            {t("goToAccount")}
          </button>
        ) : (
          status === "failed" && (
            <button type="button" onClick={onRetry} className={BUTTON_SECONDARY_SM}>
              {t("again")}
            </button>
          )
        )}
      </div>
      {status === "failed" && !onFillAccount && problem && (
        <p className="mt-1 pl-7 text-[13px] leading-snug text-muted-foreground">{problem}</p>
      )}
    </div>
  )
}

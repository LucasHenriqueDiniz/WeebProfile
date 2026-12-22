import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { generationErrorText } from "@/lib/plugins/generation-error"

/** A generation error, saved in `last_error` or answered by the API, as text to show. */
export function useGenerationErrorText(): (raw: string) => string {
  const { t } = useTranslation()
  return useCallback((raw) => generationErrorText(raw, (key, options) => t(key, options ?? {}) as string), [t])
}

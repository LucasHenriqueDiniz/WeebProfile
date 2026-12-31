"use client"

import { useState } from "react"
import { validImageDataUri } from "@weeb/weeb-plugins/custom"
import { useTranslations } from "@/i18n/use-translations"
import { prepareImage } from "@/lib/utils/prepare-picture"

/** A chosen file made into a picture the card can keep; `error` says why it could not. */
export function usePictureUpload() {
  const t = useTranslations("wizard.imageInput")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const pick = async (
    input: HTMLInputElement,
    { maxSide, maxBytes }: { maxSide: number; maxBytes: number },
    onPicture: (dataUri: string) => void
  ) => {
    const file = input.files?.[0]
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const dataUri = await prepareImage(file, { maxSide, maxBytes })
      // The generator takes only what validImageDataUri takes: check before saving.
      if (!validImageDataUri(dataUri, maxBytes)) throw new Error("errorTooBig")
      onPicture(dataUri)
    } catch (e) {
      const key = e instanceof Error && e.message.startsWith("error") ? e.message : "errorRead"
      setError(t(key, { size: Math.round(maxBytes / 1000) }))
    } finally {
      setBusy(false)
      // The same file can be chosen again
      input.value = ""
    }
  }

  return { pick, busy, error }
}

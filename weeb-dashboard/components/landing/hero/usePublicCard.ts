import { useEffect, useState, type FormEvent } from "react"
import { useAuth } from "@/hooks/useAuth"
import { useTranslations } from "@/i18n/use-translations"
import {
  parsePreviewRequest,
  previewQuery,
  wizardPathFor,
  type PreviewPluginId,
  type PreviewRequest,
} from "@/lib/preview/public-preview"
import { withReturnTo } from "@/lib/return-to"
import { platformName } from "./platforms"

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; src: string; request: PreviewRequest }
  | { status: "error"; message: string }

/** The visitor's own card, from a username and with no account (GET /api/preview). */
export function usePublicCard() {
  const t = useTranslations("landing.preview")
  const { user } = useAuth()
  const [plugin, setPlugin] = useState<PreviewPluginId>("github")
  const [username, setUsername] = useState("")
  const [state, setState] = useState<State>({ status: "idle" })

  const src = state.status === "ready" ? state.src : null
  useEffect(() => {
    return () => {
      if (src) URL.revokeObjectURL(src)
    }
  }, [src])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const parsed = parsePreviewRequest(
      new URLSearchParams({ plugin, username: username.trim(), style: "default", theme: "default", size: "half" })
    )
    if (!parsed.ok) {
      setState({ status: "error", message: t("errors.invalid") })
      return
    }
    setState({ status: "loading" })
    try {
      const response = await fetch(`/api/preview?${previewQuery(parsed.value)}`)
      if (response.ok && response.headers.get("content-type")?.includes("svg")) {
        setState({ status: "ready", src: URL.createObjectURL(await response.blob()), request: parsed.value })
        return
      }
      const code = ((await response.json().catch(() => ({}))) as { code?: string }).code
      const platform = platformName(plugin)
      const message =
        code === "PREVIEW_USER_NOT_FOUND"
          ? t("errors.notFound", { platform })
          : code === "PREVIEW_PROFILE_PRIVATE"
            ? // On Steam the profile can be public and only the games hidden
              t(plugin === "steam" ? "errors.privateSteam" : "errors.private", { platform })
            : code === "PREVIEW_UNAVAILABLE"
              ? t("errors.unavailable", { platform })
              : code === "PREVIEW_RATE_LIMITED"
                ? t("errors.rateLimited", {
                    minutes: Math.max(1, Math.ceil((Number(response.headers.get("Retry-After")) || 60) / 60)),
                  })
                : t("errors.generic")
      setState({ status: "error", message })
    } catch {
      setState({ status: "error", message: t("errors.generic") })
    }
  }

  const wizard = state.status === "ready" ? wizardPathFor(state.request) : null
  return {
    plugin,
    setPlugin: (next: PreviewPluginId) => {
      setPlugin(next)
      setState({ status: "idle" })
    },
    username,
    setUsername,
    state,
    submit,
    /** Back to the example. */
    clear: () => setState({ status: "idle" }),
    saveHref: wizard && (user ? wizard : withReturnTo("/signup", wizard)),
  }
}

export type PublicCard = ReturnType<typeof usePublicCard>

"use client"

import { LoadingAnimation } from "./LoadingAnimation"

// Loading text is hardcoded (not i18n) because this component can render as the router's
// Suspense fallback, before i18next's HTTP backend has finished fetching translations. The
// language is looked up where i18next's detector looks: the saved choice, then the browser.
const LOADING_TEXT: Record<string, string> = { en: "Loading", es: "Cargando", pt: "Carregando" }

export function loadingText(): string {
  const wanted = [...navigator.languages]
  try {
    wanted.unshift(localStorage.getItem("i18nextLng") ?? "")
  } catch {
    // Storage blocked by the browser: its own languages will do.
  }
  // An exact code anywhere in the list wins over a region of a language, as in i18next.
  const code = [...wanted, ...wanted.map((language) => language.slice(0, 2))].find((code) => code in LOADING_TEXT)
  return LOADING_TEXT[code ?? "en"]
}

/**
 * Between one screen and the next, for as long as the data takes and no longer: login, signup
 * and the panel stop rendering it the moment their own loading flag flips. It fades in after a
 * moment, so a fast load goes from one screen to the other without a flash of it.
 */
export default function LoadingScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4">
      <div role="status" className="loading-in flex flex-col items-center gap-2">
        <LoadingAnimation />
        <span className="flex items-center gap-2 text-[17px] font-extrabold">
          {loadingText()}
          <span aria-hidden className="flex gap-1">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="loading-dot h-2 w-2 rounded-full border-2 border-foreground bg-cyan-400"
                style={{ animationDelay: `${dot * 150}ms` }}
              />
            ))}
          </span>
        </span>
      </div>
    </div>
  )
}

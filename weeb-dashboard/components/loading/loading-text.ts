/**
 * What the loading and the failure screens say. Not in the translation files, because these
 * screens are on while those are still on their way, or did not arrive.
 */
const TEXT = {
  en: {
    loading: "Loading",
    slow: "This is taking longer than usual.",
    slowHint: "Your connection may be slow. You can wait or try again.",
    drawing: "Drawing your card…",
    drawingHint: "Its page opens as soon as it is ready.",
    drawingSlow: "Still drawing. A card with many platforms takes longer.",
    failed: "This page did not open.",
    failedHint: "Check your connection and try again. What you saved is safe.",
    partFailed: "This part did not load. Save your changes and reload the page.",
    retry: "Try again",
    home: "Go to the home page",
  },
  es: {
    loading: "Cargando",
    slow: "Está tardando más de lo normal.",
    slowHint: "Tu conexión puede estar lenta. Puedes esperar o intentarlo de nuevo.",
    drawing: "Dibujando tu card…",
    drawingHint: "Su página se abre en cuanto esté listo.",
    drawingSlow: "Todavía dibujando. Un card con muchas plataformas tarda más.",
    failed: "Esta página no se abrió.",
    failedHint: "Revisa tu conexión e inténtalo de nuevo. Lo que guardaste está a salvo.",
    partFailed: "Esta parte no se cargó. Guarda los cambios y recarga la página.",
    retry: "Intentar de nuevo",
    home: "Ir al inicio",
  },
  pt: {
    loading: "Carregando",
    slow: "Está demorando mais que o normal.",
    slowHint: "Sua conexão pode estar lenta. Dá para esperar ou tentar de novo.",
    drawing: "Desenhando o seu card…",
    drawingHint: "A página dele abre assim que ficar pronto.",
    drawingSlow: "Ainda desenhando. Um card com muitas plataformas demora mais.",
    failed: "Esta página não abriu.",
    failedHint: "Confira a conexão e tente de novo. O que você salvou está guardado.",
    partFailed: "Esta parte não carregou. Salve o que mudou e recarregue a página.",
    retry: "Tentar de novo",
    home: "Ir para o início",
  },
} as const

/** The language is looked up where i18next's detector looks: the saved choice, then the browser. */
export function loadingText(): (typeof TEXT)[keyof typeof TEXT] {
  const wanted = [...navigator.languages]
  try {
    wanted.unshift(localStorage.getItem("i18nextLng") ?? "")
  } catch {
    // Storage blocked by the browser: its own languages will do.
  }
  // An exact code anywhere in the list wins over a region of a language, as in i18next.
  const code = [...wanted, ...wanted.map((language) => language.slice(0, 2))].find((code) => code in TEXT)
  return TEXT[(code ?? "en") as keyof typeof TEXT]
}

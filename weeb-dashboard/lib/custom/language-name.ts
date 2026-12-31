/** "Spanish": how the request for an AI calls the reader's language. The site's Portuguese is Brazil's. */
export const languageName = (code: string): string => {
  const language = code.split("-")[0]!
  return new Intl.DisplayNames(["en"], { type: "language" }).of(language === "pt" ? "pt-BR" : language) ?? "English"
}

import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import en from "../public/locales/en/translation.json"
import es from "../public/locales/es/translation.json"
import pt from "../public/locales/pt/translation.json"
import github from "../messages/plugins/github/en.json"

/**
 * The interface in English with the real texts, without the HTTP backend the app loads them
 * from. `i18n.changeLanguage` switches to the others.
 */
export async function setUpEnglish(): Promise<void> {
  await i18n.use(initReactI18next).init({
    lng: "en",
    fallbackLng: "en",
    interpolation: { escapeValue: false },
    resources: {
      en: { translation: { ...en, plugins: { github } } },
      es: { translation: es },
      pt: { translation: pt },
    },
  })
}

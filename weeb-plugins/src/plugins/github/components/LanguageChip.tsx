import React from "react"
import { randomColorWithString } from "../../../utils/string"

/**
 * A repository's main language: the color GitHub gives it in a dot, the name in the theme's
 * color. The name used to be written in the language's color, which knows nothing of the page
 * under a card with no background: JavaScript was 1.35:1 on white, PowerShell 1.25:1 on
 * GitHub's dark page. The line around the dot keeps it visible where its color is the page's.
 */
export function LanguageChip({ language }: { language: { name: string; color: string | null } }): React.ReactElement {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 text-default-text border border-solid border-default-border">
      <span
        className="inline-block w-2 h-2 rounded-full"
        style={{
          backgroundColor: language.color ?? randomColorWithString(language.name),
          border: "1px solid currentColor",
        }}
      />
      {language.name}
    </span>
  )
}

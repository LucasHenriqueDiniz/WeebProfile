import React from "react"
import { FaCode } from "react-icons/fa"
import { GoDotFill } from "react-icons/go"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { HorizontalMultipleItemsBar } from "../../../templates/Default/HorizontalMultipleItemsBar"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalHorizontalMultipleItemsBar } from "../../../templates/Terminal/TerminalHorizontalMultipleItemsBar"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { abbreviateNumber, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { randomColorWithString } from "../../../utils/string"
import type { GithubConfig, GithubData } from "../types"

interface FavoriteLanguagesProps {
  languageData: GithubData["languages"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DefaultFavoriteLanguages = ({
  data,
  totalSize,
  maxItems,
}: {
  data: GithubData["languages"]
  totalSize: number
  maxItems: number
}) => {
  return (
    <div className="flex flex-col gap-1">
      <HorizontalMultipleItemsBar
        items={data.map((lang) => ({
          value: lang.size,
          style: { backgroundColor: lang.color ?? randomColorWithString(lang.name) },
        }))}
        total={totalSize}
      />

      {data.slice(0, maxItems).map((lang) => (
        <div key={lang.name} className="grid grid-cols-3 half:grid-cols-[minmax(0,1fr)_72px_124px] items-center">
          {/* One line: in half the column is 133px, and "Objective-C++" wrapped to a second
              line the height does not count (24px cut with 20 languages, 18/11/2026). */}
          <span className="text-base text-default flex items-center min-w-0">
            <GoDotFill color={lang.color} className="mr-2 flex-shrink-0" />
            <span className="truncate">{lang.name}</span>
          </span>
          <span className="text-base text-default flex items-center justify-end">
            {((lang.size / totalSize) * 100).toFixed(2)}%
          </span>
          <span className="text-base text-default flex items-center justify-end">
            {abbreviateNumber(lang.size)} {nounFor(lang.size, "line")}
          </span>
        </div>
      ))}
    </div>
  )
}

const TerminalFavoriteLanguages = ({
  data,
  totalSize,
  maxItems,
}: {
  data: GithubData["languages"]
  totalSize: number
  maxItems: number
}) => {
  return (
    <div className="flex flex-col gap-1">
      <TerminalHorizontalMultipleItemsBar
        items={data.map((lang) => ({
          value: lang.size,
          style: { color: lang.color ?? randomColorWithString(lang.name) },
        }))}
        total={totalSize}
      />
      {data.slice(0, maxItems).map((lang) => {
        const percentage = ((lang.size / totalSize) * 100).toFixed(1)
        const langColor = lang.color ?? randomColorWithString(lang.name)
        return (
          <TerminalLineWithDots
            key={lang.name}
            // The block carries the language's color and the name the theme's, as in
            // LanguageDot: ShaderLab (#222c37) was unreadable on the terminal's #161b22.
            title={
              <>
                <span style={{ color: langColor }}>██</span> {lang.name}
              </>
            }
            value={`${percentage}% • ${abbreviateNumber(lang.size)} ${nounFor(lang.size, "line")}`}
            titleClassName="font-semibold"
            titleStyle={{ color: "var(--terminal-color-default)" }}
          />
        )
      })}
    </div>
  )
}

export function FavoriteLanguages({ languageData, config, style, size }: FavoriteLanguagesProps): React.ReactElement {
  if (!languageData || languageData.length === 0) {
    return <></>
  }

  // Filtrar linguagens ignoradas (case-insensitive)
  let filteredLanguages = [...languageData]
  if (config.favorite_languages_ignore_languages) {
    const ignoreLanguagesArray = config.favorite_languages_ignore_languages
      .split(",")
      .map((lang) => lang.trim().toLowerCase())
    filteredLanguages = filteredLanguages.filter((lang) => !ignoreLanguagesArray.includes(lang.name.toLowerCase()))
  }

  if (filteredLanguages.length === 0) {
    return <></>
  }

  const totalSize = filteredLanguages.reduce((acc, lang) => acc + lang.size, 0)
  const maxItems = config.favorite_languages_max_languages ?? 10
  const sortedLanguages = filteredLanguages.sort((a, b) => b.size - a.size)

  const title = (config.favorite_languages_title ?? "<qnt> Languages").replace(
    "<qnt>",
    sortedLanguages.length.toString()
  )
  const hideTitle = config.favorite_languages_hide_title ?? false

  return (
    <section id="github-favorite-languages">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaCode />} />}
            <DefaultFavoriteLanguages data={sortedLanguages} totalSize={totalSize} maxItems={maxItems} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "favorite_languages",
                size,
              })}
            />
            <TerminalFavoriteLanguages data={sortedLanguages} totalSize={totalSize} maxItems={maxItems} />
          </>
        }
      />
    </section>
  )
}

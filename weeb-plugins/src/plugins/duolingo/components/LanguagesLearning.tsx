/**
 * LanguagesLearning - Componente para exibir idiomas estudados no Duolingo
 */

import React from "react"
import { FaLanguage } from "react-icons/fa"
import { CountBars, type CountBarItem } from "../../../templates/CountBars"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { TerminalList } from "../../../templates/Terminal/TerminalList"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { CascadeGroup } from "../../../templates/animations"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { capitalizeLanguage } from "../../../utils/language-icons"
import { getLanguageCode, CountryFlag } from "../../../utils/language-flags"
import type { TerminalLineProps } from "../../../templates/types"
import type { DuolingoConfig, DuolingoLanguage } from "../types"

interface LanguagesLearningProps {
  data: DuolingoLanguage[]
  config: DuolingoConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function LanguagesLearning({
  data,
  config,
  style = "default",
  size = "half",
}: LanguagesLearningProps): React.ReactElement {
  const maxItems = config.nonEssential?.languages_learning_max || 5
  const limitedData = (data ?? []).slice(0, maxItems)

  if (!data || data.length === 0) {
    return <></>
  }

  const hideTitle = config.nonEssential?.languages_learning_hide_title ?? false
  const title = config.nonEssential?.languages_learning_title || "Languages Learning"

  const items: CountBarItem[] = [...limitedData]
    .sort((a, b) => b.xp - a.xp)
    .map((lang) => ({
      name: capitalizeLanguage(lang.language),
      count: lang.xp,
      icon: (
        <CountryFlag code={getLanguageCode(lang.language)} width={20} edgeColor="var(--default-color-muted-light)" />
      ),
    }))

  const terminalLines: TerminalLineProps[] = limitedData.map((lang) => {
    const capitalizedName = capitalizeLanguage(lang.language)
    return {
      right: (
        <>
          <CountryFlag
            code={getLanguageCode(lang.language)}
            width={15}
            edgeColor="var(--terminal-color-muted-light)"
            style={{ display: "inline-block", verticalAlign: "-1px", marginRight: 6 }}
          />
          {capitalizedName}
        </>
      ),
      left: `${abbreviateNumber(lang.xp)} XP`,
    }
  })

  return (
    <section id="duolingo-languages-learning">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaLanguage />} />}
            <CountBars items={items} style="default" size={size} format={(xp) => `${abbreviateNumber(xp)} XP`} />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "duolingo",
                section: "languages_learning",
                size,
              })}
            />
            <CascadeGroup count={terminalLines.length}>
              <TerminalList data={terminalLines} />
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}

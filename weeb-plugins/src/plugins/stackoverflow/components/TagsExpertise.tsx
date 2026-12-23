/**
 * TagsExpertise - Componente para exibir tags de expertise do Stack Overflow
 */

import React from "react"
import { FaTag } from "react-icons/fa"
import { CountBars, type CountBarItem } from "../../../templates/CountBars"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { TerminalList } from "../../../templates/Terminal/TerminalList"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { CascadeGroup } from "../../../templates/animations"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { getLanguageIcon, capitalizeLanguage } from "../../../utils/language-icons"
import type { TerminalLineProps } from "../../../templates/types"
import type { StackOverflowConfig, StackOverflowTag } from "../types"

interface TagsExpertiseProps {
  data: StackOverflowTag[]
  config: StackOverflowConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function TagsExpertise({
  data,
  config,
  style = "default",
  size = "half",
}: TagsExpertiseProps): React.ReactElement {
  if (!data || data.length === 0) {
    return <></>
  }

  const hideTitle = config.nonEssential?.tags_expertise_hide_title || false
  const title = config.nonEssential?.tags_expertise_title || "Programming Expertise"
  const maxItems = config.nonEssential?.tags_expertise_max || 5

  const limitedData = data.slice(0, maxItems)

  const items: CountBarItem[] = [...limitedData]
    .sort((a, b) => b.score - a.score)
    .map((tag) => {
      const LanguageIcon = getLanguageIcon(tag.name)
      return {
        name: capitalizeLanguage(tag.name),
        count: tag.score,
        icon: <LanguageIcon className="w-3.5 h-3.5 text-default-muted flex-shrink-0" />,
      }
    })

  const terminalLines: TerminalLineProps[] = limitedData.map((tag) => {
    const capitalizedName = capitalizeLanguage(tag.name)
    return {
      right: capitalizedName,
      left: `${abbreviateNumber(tag.score)} score`,
    }
  })

  return (
    <section id="stackoverflow-tags-expertise">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaTag />} />}
            <CountBars items={items} style="default" size={size} format={abbreviateNumber} />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "stackoverflow",
                section: "tags_expertise",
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

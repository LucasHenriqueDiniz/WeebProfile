/**
 * CompletedKata - Componente para exibir kata completados do Codewars
 */

import React from "react"
import { FaCheckCircle } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { DefaultList } from "../../../templates/Default/DefaultList"
import { TerminalList } from "../../../templates/Terminal/TerminalList"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { CascadeGroup } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { ListItemProps, TerminalLineProps } from "../../../templates/types"
import type { CodewarsConfig, CodewarsKata } from "../types"

interface CompletedKataProps {
  data: CodewarsKata[]
  config: CodewarsConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

/**
 * The color Codewars gives the kyu, for a dot next to it. The text stays in the theme's color:
 * no color reads well on both a white card and a dark one, and "6 kyu" was white on white.
 */
function kyuColor(difficulty: string): string {
  const kyu = parseInt(difficulty)
  if (kyu >= 7) return "#E6E6E6" // White
  if (kyu >= 5) return "#ECB613" // Yellow
  if (kyu >= 3) return "#3C7EBB" // Blue
  return "#866CC7" // Purple
}

export function CompletedKata({
  data,
  config,
  style = "default",
  size = "half",
}: CompletedKataProps): React.ReactElement {
  if (!data || data.length === 0) {
    return <></>
  }

  const hideTitle = config.nonEssential?.completed_kata_hide_title || false
  const title = config.nonEssential?.completed_kata_title || "Completed Coding Challenges"
  const maxItems = config.nonEssential?.completed_kata_max || 5

  const limitedData = data.slice(0, maxItems)

  const listItems: ListItemProps[] = limitedData.map((kata) => {
    const { difficulty } = kata

    return {
      right: kata.name,
      center: difficulty
        ? ((
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block w-2 h-2 rounded-full"
                style={{ backgroundColor: kyuColor(difficulty), border: "1px solid currentColor" }}
              />
              {difficulty}
            </span>
          ) as any)
        : undefined,
      left: kata.completedAt ? new Date(kata.completedAt).toLocaleDateString() : "",
    }
  })

  const terminalLines: TerminalLineProps[] = limitedData.map((kata) => ({
    right: kata.name,
    left: kata.difficulty
      ? `${kata.difficulty}${kata.completedAt ? ` (${new Date(kata.completedAt).toLocaleDateString()})` : ""}`
      : kata.completedAt
        ? new Date(kata.completedAt).toLocaleDateString()
        : "",
  }))

  return (
    <section id="codewars-completed-kata">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaCheckCircle />} />}
            <DefaultList data={listItems} />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "codewars",
                section: "completed_kata",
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

/**
 * CompletedKata - Componente para exibir kata completados do Codewars
 */

import React from "react"
import { FaCheckCircle } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { LineRows, type LineRow } from "../../../templates/Default/LineRows"
import { TerminalList } from "../../../templates/Terminal/TerminalList"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { CascadeGroup } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { TerminalLineProps } from "../../../templates/types"
import { formatDay } from "../../shared/utils/formatting"
import { KYU_BADGE_WIDTH, KyuBadge } from "./KyuBadge"
import type { CodewarsConfig, CodewarsKata } from "../types"

interface CompletedKataProps {
  data: CodewarsKata[]
  config: CodewarsConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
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

  const rows: LineRow[] = limitedData.map((kata) => ({
    lead: kata.difficulty ? <KyuBadge rank={kata.difficulty} /> : undefined,
    title: kata.name,
    meta: kata.completedAt ? formatDay(kata.completedAt) : undefined,
  }))

  const terminalLines: TerminalLineProps[] = limitedData.map((kata) => ({
    right: kata.name,
    left: kata.difficulty
      ? `${kata.difficulty}${kata.completedAt ? ` (${formatDay(kata.completedAt)})` : ""}`
      : kata.completedAt
        ? formatDay(kata.completedAt)
        : "",
  }))

  return (
    <section id="codewars-completed-kata">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaCheckCircle />} />}
            <LineRows rows={rows} leadWidth={KYU_BADGE_WIDTH} />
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

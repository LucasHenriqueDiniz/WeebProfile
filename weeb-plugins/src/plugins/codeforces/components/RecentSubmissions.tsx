/**
 * RecentSubmissions - Componente para exibir submissões recentes do Codeforces
 */

import React from "react"
import { FaCheckCircle, FaClock, FaCode, FaExclamationCircle, FaTimesCircle } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { LineRows, type LineRow } from "../../../templates/Default/LineRows"
import { TerminalList } from "../../../templates/Terminal/TerminalList"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { CascadeGroup } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { formatDay } from "../../shared/utils/formatting"
import type { TerminalLineProps } from "../../../templates/types"
import type { CodeforcesConfig, CodeforcesSubmission } from "../types"

/** The mark says accepted or not; only what went wrong is worth words. */
function verdictOf(verdict: string): { color: string; label: string | null; Icon: typeof FaCheckCircle } {
  const lower = verdict.toLowerCase()
  if (lower.includes("accepted") || lower === "ok") return { color: "#2da44e", label: null, Icon: FaCheckCircle }
  if (lower.includes("wrong")) return { color: "#e5484d", label: verdict, Icon: FaTimesCircle }
  // Before the time limit: "runtime" has "time" in it.
  if (lower.includes("runtime")) return { color: "#8e6bd8", label: verdict, Icon: FaExclamationCircle }
  if (lower.includes("time") || lower.includes("memory")) return { color: "#d98a00", label: verdict, Icon: FaClock }
  return { color: "#8b949e", label: verdict, Icon: FaExclamationCircle }
}

interface RecentSubmissionsProps {
  data: CodeforcesSubmission[]
  config: CodeforcesConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

export function RecentSubmissions({
  data,
  config,
  style = "default",
  size = "half",
}: RecentSubmissionsProps): React.ReactElement {
  if (!data || data.length === 0) {
    return <></>
  }

  const hideTitle = config.nonEssential?.recent_submissions_hide_title || false
  const title = config.nonEssential?.recent_submissions_title || "Recent Code Submissions"
  const maxItems = config.nonEssential?.recent_submissions_max || 5

  const limitedData = data.slice(0, maxItems)

  const rows: LineRow[] = limitedData.map((sub) => {
    const { color, label, Icon } = verdictOf(sub.verdict)
    return {
      lead: <Icon size={14} style={{ color }} />,
      title: sub.problem,
      meta: (
        <>
          {label && <span style={{ color, fontWeight: 500 }}>{label}</span>}
          {label && sub.date && " · "}
          {sub.date && formatDay(sub.date)}
        </>
      ),
    }
  })

  const terminalLines: TerminalLineProps[] = limitedData.map((sub) => ({
    right: sub.problem,
    left: `${sub.verdict}${sub.date ? ` (${formatDay(sub.date)})` : ""}`,
  }))

  return (
    <section id="codeforces-recent-submissions">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaCode />} />}
            <LineRows rows={rows} leadWidth={14} />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "codeforces",
                section: "recent_submissions",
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

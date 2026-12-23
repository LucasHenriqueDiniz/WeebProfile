import React from "react"
import { FaClock, FaCode, FaCodeBranch, FaComment, FaExclamationCircle } from "react-icons/fa"
import { RiGitClosePullRequestLine, RiGitMergeLine, RiGitPullRequestLine } from "react-icons/ri"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { useItemCascade, withCascade } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { formatRelativeTimeShort } from "../../shared/utils/formatting"
import { abbreviateNumber } from "../../../utils/number"
import type { IconType } from "react-icons"
import { listColumns, Rows, TextRow } from "./rows"
import type { GithubConfig, GithubData } from "../types"
import { ExternalLink } from "../../../utils/external-link"

interface RecentActivityProps {
  data: GithubData["recentActivity"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

// Formatação de label de dia (Today, Yesterday, etc)
function formatDayLabel(dateString: string): string {
  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  // Resetar horas para comparação
  const dateDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const yesterdayDay = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate())

  if (dateDay.getTime() === todayDay.getTime()) {
    return "Today"
  } else if (dateDay.getTime() === yesterdayDay.getTime()) {
    return "Yesterday"
  } else {
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
  }
}

/** GitHub's own colors for what happened, in tones that read on a light page and on a dark one. */
const EVENTS: Record<string, { label: string; color: string; Icon: IconType }> = {
  commit: { label: "Pushed", color: "#8b949e", Icon: FaCode },
  pr: { label: "Opened", color: "#2da44e", Icon: RiGitPullRequestLine },
  issue: { label: "Issue", color: "#2da44e", Icon: FaExclamationCircle },
  comment: { label: "Commented", color: "#8b949e", Icon: FaComment },
  branch: { label: "Branch", color: "#4c8df6", Icon: FaCodeBranch },
  merged: { label: "Merged", color: "#8957e5", Icon: RiGitMergeLine },
  closed: { label: "Closed", color: "#e5484d", Icon: RiGitClosePullRequestLine },
}

/**
 * One event, two lines: what it was and the day, then what kind, where and how big. Each used
 * to take four lines under a heading with the day, and the day again as "1/15/2025".
 */
const DefaultRecentActivity = ({
  data,
  max,
  size,
}: {
  data: GithubData["recentActivity"]
  max: number
  size: "half" | "full"
}) => {
  if (!data || data.length === 0) {
    return <div className="text-default-muted text-sm">No recent activity</div>
  }
  const newestFirst = data.slice(0, max).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return (
    <div style={{ marginTop: 4 }}>
      <Rows columns={listColumns(size)}>
        {newestFirst.map((activity, index) => {
          const { label, color, Icon } = EVENTS[activity.type] ?? EVENTS["commit"]!
          return (
            <TextRow
              key={index}
              href={activity.url}
              lead={
                <span
                  className="flex items-center justify-center rounded-full flex-shrink-0"
                  style={{ width: 30, height: 30, marginTop: 5, color, background: `${color}24` }}
                >
                  <Icon size={15} style={{ color }} />
                </span>
              }
              title={activity.title}
              end={
                <span className="flex-shrink-0 text-default-muted" style={{ fontSize: 13 }}>
                  {formatDayLabel(activity.date)}
                </span>
              }
              detail={
                <>
                  <span className="truncate">
                    {label} · {activity.repository}
                  </span>
                  {activity.filesChanged && (
                    <span className="flex-shrink-0 font-medium">
                      {activity.filesChanged.additions > 0 && (
                        <span style={{ color: "#2da44e" }}>+{abbreviateNumber(activity.filesChanged.additions)}</span>
                      )}{" "}
                      {activity.filesChanged.deletions > 0 && (
                        <span style={{ color: "#e5484d" }}>−{abbreviateNumber(activity.filesChanged.deletions)}</span>
                      )}
                    </span>
                  )}
                </>
              }
            />
          )
        })}
      </Rows>
    </div>
  )
}

// Terminal mode: git log style
const TerminalRecentActivity = ({ data, max }: { data: GithubData["recentActivity"]; max: number }) => {
  const cascade = useItemCascade(Math.min(data?.length ?? 0, max))
  if (!data || data.length === 0) {
    return <div className="text-terminal-muted text-sm">No recent activity</div>
  }

  const activities = data.slice(0, max)

  const getTypeSymbol = (type: string) => {
    switch (type) {
      case "commit":
        return "PUSH"
      case "pr":
        return "PR"
      case "issue":
        return "ISSUE"
      case "comment":
        return "CMT"
      case "branch":
        return "BRANCH"
      case "merged":
        return "MERGE"
      case "closed":
        return "CLOSED"
      default:
        return "EVT"
    }
  }

  return (
    <div className={withCascade("flex flex-col font-mono text-sm", cascade)} style={cascade?.style}>
      {activities.map((activity, index) => {
        const relativeTime = formatRelativeTimeShort(activity.date)
        const typeSymbol = getTypeSymbol(activity.type)

        return (
          <ExternalLink key={index} href={activity.url} className="flex items-start gap-2 text-terminal-text">
            <span className="text-terminal-muted">*</span>
            <span className="text-terminal-muted w-14 shrink-0 truncate">{relativeTime}</span>
            <span className="text-terminal-highlight w-16 shrink-0 truncate">{typeSymbol}</span>
            <span className="text-terminal-muted w-32 shrink-0 truncate">{activity.repository}</span>
            <span className="text-terminal-text truncate">{activity.title}</span>
          </ExternalLink>
        )
      })}
    </div>
  )
}

export function GithubRecentActivity({ data, config, style, size }: RecentActivityProps): React.ReactElement {
  const title = config.recent_activity_title ?? "Recent Activity"
  const hideTitle = config.recent_activity_hide_title ?? false
  const max = config.recent_activity_max ?? 10

  if (!data || data.length === 0) {
    return <></>
  }

  const activities = data.slice(0, max)

  return (
    <section id="github-recent-activity">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaClock />} />}
            <DefaultRecentActivity data={activities} max={max} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "recent_activity",
                size,
              })}
            />
            <TerminalRecentActivity data={activities} max={max} />
          </>
        }
      />
    </section>
  )
}

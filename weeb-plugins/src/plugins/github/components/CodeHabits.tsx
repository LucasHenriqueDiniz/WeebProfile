import React from "react"
import { FaCode } from "react-icons/fa"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalHorizontalMultipleItemsBar } from "../../../templates/Terminal/TerminalHorizontalMultipleItemsBar"
import { TerminalLine } from "../../../templates/Terminal/TerminalLine"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { abbreviateNumber, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { randomColorWithString } from "../../../utils/string"
import { BigStats } from "../../../templates/Default/BigStats"
import { BarRows, HourColumns } from "./CodeHabitsBars"
import type { GithubConfig, GithubData } from "../types"
import { type CodeHabitsVariant, codeHabitsVariant } from "./code-habits-insights"
import { DefaultPunchcard, DefaultSummary, TerminalPunchcard, TerminalSummary } from "./CodeHabitsVariants"

/** " (UTC-3)" next to the hours, so a reader knows whose clock they are on. Old data has no zone. */
const zoneSuffix = (data: { timeZoneLabel?: string }): string => (data.timeZoneLabel ? ` (${data.timeZoneLabel})` : "")

interface CodeHabitsProps {
  data: GithubData["codeHabits"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

export const CODE_HABITS_GAP = 14
export const CHART_LABEL_HEIGHT = 22

const ChartLabel = ({ children }: { children: React.ReactNode }) => (
  <h3 className="font-medium text-default-muted" style={{ fontSize: 13, lineHeight: `${CHART_LABEL_HEIGHT}px` }}>
    {children}
  </h3>
)

const DefaultCodeHabits = ({
  data,
  hideLanguages,
  hideStats,
  hideWeekdays,
  hideHours,
  hideFooter,
  variant = "bars",
  size = "half",
}: {
  data: GithubData["codeHabits"]
  hideLanguages?: boolean
  hideStats?: boolean
  hideWeekdays?: boolean
  hideHours?: boolean
  hideFooter?: boolean
  variant?: CodeHabitsVariant
  size?: "half" | "full"
}) => {
  const languages = Object.entries(data.languages ?? {})
    .sort(([, a], [, b]) => b.count - a.count)
    .slice(0, 7)
  const languageTotal = Object.values(data.languages ?? {}).reduce((sum, { count }) => sum + count, 0)
  const busiestDay = Math.max(1, ...Object.values(data.commitsByDay ?? {}))
  const showDays = variant === "bars" && !hideWeekdays
  const showLanguages = variant === "bars" && !hideLanguages && languages.length > 0

  return (
    <div className="flex flex-col" style={{ gap: CODE_HABITS_GAP, marginTop: 4 }}>
      {variant === "punchcard" && <DefaultPunchcard data={data} size={size} />}
      {variant === "summary" && <DefaultSummary data={data} />}

      {variant === "bars" && !hideHours && (
        <div className="flex flex-col">
          <ChartLabel>Commits by hour{zoneSuffix(data)}</ChartLabel>
          <HourColumns
            commits={data.commitsByHour ?? {}}
            color="var(--default-color-highlight)"
            mutedColor="var(--default-color-muted)"
          />
        </div>
      )}

      {(showDays || showLanguages) && (
        <div className="flex w-full" style={{ gap: size === "half" ? 24 : 48 }}>
          {showDays && (
            <div className="flex flex-col flex-1 min-w-0">
              <ChartLabel>By weekday</ChartLabel>
              <BarRows
                nameWidth={30}
                rows={DAYS.map((day) => {
                  const commits = data.commitsByDay?.[day] || 0
                  return {
                    name: day.slice(0, 3),
                    value: abbreviateNumber(commits),
                    share: commits / busiestDay,
                    color: "var(--default-color-highlight)",
                  }
                })}
              />
            </div>
          )}
          {showLanguages && (
            <div className="flex flex-col flex-1 min-w-0">
              <ChartLabel>Languages</ChartLabel>
              <BarRows
                nameWidth={size === "half" ? 72 : 96}
                rows={languages.map(([name, { count, color }]) => ({
                  name,
                  value: `${Math.round((count / Math.max(1, languageTotal)) * 100)}%`,
                  share: count / Math.max(1, languages[0]![1].count),
                  color: color ?? randomColorWithString(name),
                }))}
              />
            </div>
          )}
        </div>
      )}

      {!hideStats && data.commitStats && (
        <BigStats
          items={[
            {
              value: abbreviateNumber(data.commitStats.averageChangesPerCommit || 0),
              label: nounFor(abbreviateNumber(data.commitStats.averageChangesPerCommit || 0), "avg. change"),
            },
            {
              value: abbreviateNumber(data.commitStats.totalFilesChanged || 0),
              label: `${nounFor(data.commitStats.totalFilesChanged || 0, "file")} changed`,
            },
            { value: abbreviateNumber(data.commitStats.largestCommit || 0), label: "largest commit" },
          ]}
        />
      )}

      {!hideFooter && (
        <div className="text-xs text-default-muted">
          From the last <AnimatedNumber value={data.analyzedCommits || 0} />{" "}
          {nounFor(data.analyzedCommits || 0, "commit")}
        </div>
      )}
    </div>
  )
}

// A fixed line: with the font's own line height WebKit drew these labels 18px, the others 19.
const TerminalLabel = ({ children }: { children: React.ReactNode }) => (
  <span className="text-terminal-muted my-1" style={{ lineHeight: "19px" }}>
    {children}
  </span>
)

const TerminalCodeHabits = ({
  data,
  hideLanguages,
  hideStats,
  hideWeekdays,
  hideHours,
  hideFooter,
  variant = "bars",
  size = "half",
}: {
  data: GithubData["codeHabits"]
  hideLanguages?: boolean
  hideStats?: boolean
  hideWeekdays?: boolean
  hideHours?: boolean
  hideFooter?: boolean
  variant?: CodeHabitsVariant
  size?: "half" | "full"
}) => {
  const maxCommitsByDay =
    data.commitsByDay && Object.values(data.commitsByDay).length > 0 ? Math.max(...Object.values(data.commitsByDay)) : 0

  const getBarChart = (value: number, max: number, width: number = 38): string => {
    const filled = Math.round(((value || 0) / (max || 1)) * width)
    return "█".repeat(filled) + "░".repeat(width - filled)
  }

  return (
    <div className="flex flex-col gap-1">
      {variant === "punchcard" && <TerminalPunchcard data={data} size={size} />}
      {variant === "summary" && <TerminalSummary data={data} size={size} />}

      {variant === "bars" && !hideHours && (
        <>
          <TerminalLabel>{`Commits by Hour${zoneSuffix(data)}:`}</TerminalLabel>
          <div className="px-1" style={{ width: "100%", boxSizing: "border-box" }}>
            <HourColumns
              commits={data.commitsByHour ?? {}}
              color="var(--terminal-color-success)"
              mutedColor="var(--terminal-color-muted)"
            />
          </div>
        </>
      )}

      {/* Days */}
      {variant === "bars" && !hideWeekdays && (
        <>
          <TerminalLabel>Commits by Day:</TerminalLabel>
          {DAYS.map((day) => {
            const commits = data.commitsByDay[day] || 0
            return (
              <span key={day} className="flex items-center overflow-hidden text-sm">
                <span className="text-terminal-muted w-12">{day.slice(0, 3)}</span>
                <span className="text-terminal-success">{getBarChart(commits, maxCommitsByDay)}</span>
                <span className="text-terminal-muted">{abbreviateNumber(commits)}</span>
              </span>
            )
          })}
        </>
      )}

      {/* Languages */}
      {variant === "bars" && !hideLanguages && data.languages && Object.keys(data.languages).length > 0 && (
        <>
          <TerminalLabel>Recent Languages:</TerminalLabel>
          <TerminalHorizontalMultipleItemsBar
            total={Object.values(data.languages).reduce((acc, curr) => acc + curr.count, 0)}
            items={Object.entries(data.languages).map(([lang, { count, color }]) => ({
              value: count,
              style: { color: color ?? randomColorWithString(lang) },
            }))}
          />
          {Object.entries(data.languages)
            .sort(([, a], [, b]) => b.count - a.count)
            .slice(0, 5)
            .map(([lang, { count, color }]) => (
              <span className="flex flex-col" key={lang}>
                <TerminalLine
                  className={{ right: "mt-[0.25rem] capitalize" }}
                  // A fixed line: with the font's own line height Firefox drew each row
                  // 21px, Chrome and WebKit 20.
                  style={{
                    right: { lineHeight: "1rem" },
                    left: { lineHeight: "1rem" },
                  }}
                  right={
                    <>
                      <span style={{ color: color ?? randomColorWithString(lang) }}>██</span> {lang}
                    </>
                  }
                  left={abbreviateNumber(count)}
                />
              </span>
            ))}
        </>
      )}

      {/* Stats */}
      {!hideStats && data.commitStats && (
        <>
          <TerminalLabel>Commit Statistics:</TerminalLabel>
          <TerminalLineWithDots
            title="Avg. Changes per Commit"
            value={abbreviateNumber(data.commitStats.averageChangesPerCommit || 0)}
          />
          <TerminalLineWithDots
            title="Total Files Changed"
            value={abbreviateNumber(data.commitStats.totalFilesChanged || 0)}
          />
          <TerminalLineWithDots title="Largest Commit" value={abbreviateNumber(data.commitStats.largestCommit || 0)} />
        </>
      )}

      {!hideFooter && (
        <span className="text-terminal-muted text-right text-xs mt-1">
          {abbreviateNumber(data.analyzedCommits || 0)} {nounFor(data.analyzedCommits || 0, "commit")} analyzed
        </span>
      )}
    </div>
  )
}

export function GithubCodeHabits({ data, config, style, size }: CodeHabitsProps): React.ReactElement {
  if (!data) {
    return <></>
  }

  const title = config.code_habits_title ?? "Code Habits"
  const hideTitle = config.code_habits_hide_title ?? false
  const hideLanguages = config.code_habits_hide_languages ?? false
  const hideStats = config.code_habits_hide_stats ?? false
  const hideWeekdays = config.code_habits_hide_weekdays ?? false
  const hideHours = config.code_habits_hide_hours ?? false
  const hideFooter = config.code_habits_hide_footer ?? false
  const variant = codeHabitsVariant(config, data)

  return (
    <section id="github-code-habits">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaCode />} />}
            <DefaultCodeHabits
              data={data}
              hideLanguages={hideLanguages}
              hideStats={hideStats}
              hideWeekdays={hideWeekdays}
              hideHours={hideHours}
              hideFooter={hideFooter}
              variant={variant}
              size={size}
            />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "code-habits",
                size,
              })}
            />
            <TerminalCodeHabits
              data={data}
              hideLanguages={hideLanguages}
              hideStats={hideStats}
              hideWeekdays={hideWeekdays}
              hideHours={hideHours}
              hideFooter={hideFooter}
              variant={variant}
              size={size}
            />
          </>
        }
      />
    </section>
  )
}

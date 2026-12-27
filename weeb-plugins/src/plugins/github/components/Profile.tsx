import React from "react"
import { FaGithub, FaUserFriends } from "react-icons/fa"
import { RiGitRepositoryLine } from "react-icons/ri"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { useItemCascade, withCascade } from "../../../templates/animations"
import { ImageComponent } from "../../../utils/image"
import { abbreviateNumber, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { profileNameLines } from "../height"
import type { GithubConfig, GithubData } from "../types"
import { getCalendarColor } from "../utils"

interface ProfileProps {
  data: GithubData["user"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DefaultProfile = ({ data, size }: { data: GithubData["user"]; size: "half" | "full" }) => {
  const years = new Date().getFullYear() - new Date(data.createdAt).getFullYear()
  const isHalfMode = size === "half"
  const weeksToShow = isHalfMode ? 12 : 24
  const weeks = data.contributionCalendar.weeks.slice(-weeksToShow)
  const cascade = useItemCascade(weeks.length)
  const nameLines = profileNameLines(data.name ?? "", size)

  return (
    <div className="flex flex-col">
      {/* Avatar Header */}
      <div className="w-full overflow-hidden flex items-center gap-1.5 border-0 border-b border-default-highlight border-solid pb-0.5 my-1.5">
        <ImageComponent
          url64={data.avatarUrl}
          alt={`${data.name}'s avatar`}
          width={45}
          height={45}
          className="rounded-full pb-0.5"
        />
        <div className="min-w-0">
          <h2
            className={`text-lg font-semibold text-default-text ${nameLines === 2 ? "line-clamp-2 break-words" : "truncate"}`}
          >
            {data.name}
          </h2>
          <p className="text-default-muted text-sm">@{data.login}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3 text-base half:text-sm">
        <div className="flex flex-col gap-1">
          <div className="flex flex-row items-center gap-2 truncate text-default-text">
            <FaGithub className="text-default-muted" />
            <span>
              Joined <AnimatedNumber value={years} /> {nounFor(years, "year")} ago
            </span>
          </div>
          <div className="flex flex-row items-center gap-2 truncate text-default-text">
            <FaUserFriends className="text-default-muted" />
            <span>
              <AnimatedNumber value={abbreviateNumber(data.followers)} /> {nounFor(data.followers, "follower")}
            </span>
          </div>
        </div>

        {/* Contribution Calendar */}
        <div className="flex flex-col justify-between">
          <div className={withCascade("flex gap-1", cascade)} style={cascade?.style}>
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex gap-1">
                {week.contributionDays.slice(-1).map((day, dayIndex) => (
                  <div
                    key={`${weekIndex}-${dayIndex}`}
                    className="h-3 w-3 rounded-sm"
                    style={{ backgroundColor: getCalendarColor(day.color || "") }}
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1 text-default-text truncate">
            <RiGitRepositoryLine />
            Contributed to {data.repositoriesContributedTo}{" "}
            {isHalfMode
              ? nounFor(data.repositoriesContributedTo, "repo")
              : nounFor(data.repositoriesContributedTo, "repository", "repositories")}
          </div>
        </div>
      </div>
    </div>
  )
}

const TerminalProfile = ({ data }: { data: GithubData["user"] }) => {
  const years = new Date().getFullYear() - new Date(data.createdAt).getFullYear()

  return (
    <>
      <TerminalLineWithDots title="GitHub Profile" value={`@${data.login}`} />
      <TerminalLineWithDots title="Member for" value={`${years} ${nounFor(years, "year")}`} />
      <TerminalLineWithDots title="Followers" value={abbreviateNumber(data.followers)} />
      <TerminalLineWithDots title="Following" value={abbreviateNumber(data.following)} />
      <TerminalLineWithDots
        title="Contributed to"
        value={`${data.repositoriesContributedTo} ${nounFor(data.repositoriesContributedTo, "repository", "repositories")}`}
      />
    </>
  )
}

export function GithubProfile({ data, style, size }: ProfileProps): React.ReactElement {
  return (
    <section id="github-profile">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={<DefaultProfile data={data} size={size} />}
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "profile",
                size,
              })}
            />
            <TerminalProfile data={data} />
          </>
        }
      />
    </section>
  )
}

import React from "react"
import { AiOutlineEye, AiOutlineStar } from "react-icons/ai"
import { FaCode, FaComment, FaExclamationCircle, FaHistory } from "react-icons/fa"
import { GoCodeReview } from "react-icons/go"
import { HiUsers } from "react-icons/hi"
import { RiGitPullRequestLine, RiGitRepositoryLine } from "react-icons/ri"
import { StatPairs } from "../../../templates/Default/StatPairs"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"

interface ActivityProps {
  data: GithubData["activity"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

/** Numbers side by side: two columns in half, three in full. */
export const statColumns = (size: "half" | "full"): number => (size === "full" ? 3 : 2)
export const ACTIVITY_ITEMS = 9

const DefaultActivity = ({ data, size }: { data: GithubData["activity"]; size: "half" | "full" }) => {
  const items = [
    {
      icon: <FaCode className="fill-current" />,
      label: "Commits",
      value: abbreviateNumber(data.totalCommitContributions),
    },
    {
      icon: <RiGitPullRequestLine className="fill-current" />,
      label: "Pull requests",
      value: abbreviateNumber(data.totalPullRequestContributions),
    },
    {
      icon: <GoCodeReview className="fill-current" />,
      label: "Reviews",
      value: abbreviateNumber(data.totalPullRequestReviewContributions),
    },
    {
      icon: <FaExclamationCircle className="fill-current" />,
      label: "Issues",
      value: abbreviateNumber(data.totalIssueContributions),
    },
    {
      icon: <FaComment className="fill-current" />,
      label: "Comments",
      value: abbreviateNumber(data.issueComments),
    },
    {
      icon: <RiGitRepositoryLine className="fill-current" />,
      label: "Organizations",
      value: abbreviateNumber(data.organizations),
    },
    {
      icon: <HiUsers className="fill-current" />,
      label: "Following",
      value: abbreviateNumber(data.following),
    },
    {
      icon: <AiOutlineStar className="fill-current" />,
      label: "Starred",
      value: abbreviateNumber(data.starredRepositories),
    },
    {
      icon: <AiOutlineEye className="fill-current" />,
      label: "Watching",
      value: abbreviateNumber(data.watching),
    },
  ]

  return <StatPairs items={items} columns={statColumns(size)} />
}

const TerminalActivity = ({ data }: { data: GithubData["activity"] }) => {
  const gridData = [
    {
      title: "Commits",
      value: abbreviateNumber(data.totalCommitContributions),
    },
    {
      title: "PRs Created",
      value: abbreviateNumber(data.totalPullRequestContributions),
    },
    {
      title: "PR Reviews",
      value: abbreviateNumber(data.totalPullRequestReviewContributions),
    },
    {
      title: "Issues",
      value: abbreviateNumber(data.totalIssueContributions),
    },
    {
      title: "Comments",
      value: abbreviateNumber(data.issueComments),
    },
    {
      title: "Organizations",
      value: abbreviateNumber(data.organizations),
    },
    {
      title: "Following",
      value: abbreviateNumber(data.following),
    },
    {
      title: "Starred",
      value: abbreviateNumber(data.starredRepositories),
    },
    {
      title: "Watching",
      value: abbreviateNumber(data.watching),
    },
  ]

  return <TerminalGrid data={gridData} rightText="Activity" leftText="Count" />
}

export function GithubActivity({ data, config, style, size }: ActivityProps): React.ReactElement {
  const title = config.activity_title ?? "Activity"
  const hideTitle = config.activity_hide_title ?? false

  return (
    <section id="github-activity">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaHistory />} />}
            <DefaultActivity data={data} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "activity",
                size,
              })}
            />
            <TerminalActivity data={data} />
          </>
        }
      />
    </section>
  )
}

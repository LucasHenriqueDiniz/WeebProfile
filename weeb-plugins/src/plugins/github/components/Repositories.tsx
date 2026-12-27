import React from "react"
import { FaBox, FaCodeBranch, FaDatabase, FaEye, FaHeart, FaStar } from "react-icons/fa"
import { RiGitRepositoryLine } from "react-icons/ri"
import { TbLicense } from "react-icons/tb"
import { StatPairs } from "../../../templates/Default/StatPairs"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { abbreviateNumber, formatDiskUsage, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"
import { statColumns } from "./Activity"

export const REPOSITORIES_ITEMS = 7

/** "MIT (12)", "GPL-3.0 (12)": the whole name of the GPL lost its version and the count. */
function licenseLabel({ name, spdxId, count }: GithubData["favoriteLicense"]): string {
  if (count === 0) return "None"
  // NOASSERTION is what GitHub answers for a license it does not know ("Other")
  const short = spdxId && spdxId !== "NOASSERTION" ? spdxId : name.replace(/ License$/, "")
  return `${short} (${count})`
}

const DefaultRepositories = ({
  data,
  totalDiskUsage,
  sponsoringCount,
  favoriteLicense,
  size,
}: {
  data: GithubData["repositories"]
  totalDiskUsage: number
  sponsoringCount: number
  favoriteLicense: GithubData["favoriteLicense"]
  size: "half" | "full"
}) => {
  const items = [
    {
      icon: <FaStar className="fill-current" />,
      label: "Stars",
      value: abbreviateNumber(data.nodes.reduce((acc, repo) => acc + (repo.stargazerCount || 0), 0)),
    },
    {
      icon: <FaCodeBranch className="fill-current" />,
      label: "Forks",
      value: abbreviateNumber(data.nodes.reduce((acc, repo) => acc + (repo.forkCount || 0), 0)),
    },
    {
      icon: <FaEye className="fill-current" />,
      label: "Watchers",
      value: abbreviateNumber(data.nodes.reduce((acc, repo) => acc + (repo.watchers?.totalCount || 0), 0)),
    },
    {
      icon: <FaBox className="fill-current" />,
      label: "Packages",
      value: abbreviateNumber(data.nodes.reduce((acc, repo) => acc + (repo.packages?.totalCount || 0), 0)),
    },
    {
      icon: <FaHeart className="fill-current" />,
      label: "Sponsoring",
      value: abbreviateNumber(sponsoringCount),
    },
    {
      icon: <FaDatabase className="fill-current" />,
      label: "Disk usage",
      value: formatDiskUsage(totalDiskUsage),
    },
    {
      // Drawn in strokes: filled, it is a blot.
      icon: <TbLicense />,
      label: "License",
      value: licenseLabel(favoriteLicense),
    },
  ]

  return <StatPairs items={items} columns={statColumns(size)} />
}

const TerminalRepositories = ({
  data,
  totalDiskUsage,
  sponsoringCount,
  favoriteLicense,
}: {
  data: GithubData["repositories"]
  totalDiskUsage: number
  sponsoringCount: number
  favoriteLicense: GithubData["favoriteLicense"]
}) => {
  const gridData = [
    {
      title: "Repositories",
      value: `${abbreviateNumber(data.totalCount)} ${nounFor(data.totalCount, "repo")}`,
    },
    {
      title: "Stars",
      value: abbreviateNumber(data.nodes.reduce((acc, repo) => acc + repo.stargazerCount, 0)),
    },
    {
      title: "Forks",
      value: abbreviateNumber(data.nodes.reduce((acc, repo) => acc + repo.forkCount, 0)),
    },
    {
      title: "Watchers",
      value: abbreviateNumber(data.nodes.reduce((acc, repo) => acc + (repo.watchers?.totalCount || 0), 0)),
    },
    {
      title: "Packages",
      value: abbreviateNumber(data.nodes.reduce((acc, repo) => acc + (repo.packages?.totalCount || 0), 0)),
    },
    {
      title: "Sponsoring",
      value: abbreviateNumber(sponsoringCount || 0),
    },
    {
      title: "Disk Usage",
      value: formatDiskUsage(totalDiskUsage),
    },
    {
      title: "License",
      value: licenseLabel(favoriteLicense),
    },
  ]

  return <TerminalGrid data={gridData} rightText="Metric" leftText="Value" />
}

interface RepositoriesProps {
  data: GithubData["repositories"]
  totalDiskUsage: number
  sponsoringCount: number
  favoriteLicense: GithubData["favoriteLicense"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

export function GithubRepositories({
  data,
  totalDiskUsage,
  sponsoringCount,
  favoriteLicense,
  config,
  style,
  size,
}: RepositoriesProps): React.ReactElement {
  const title = (config.repositories_title ?? "<qnt> Repositories").replace("<qnt>", abbreviateNumber(data.totalCount))
  const hideTitle = config.repositories_hide_title ?? false

  return (
    <section id="github-repositories">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<RiGitRepositoryLine />} />}
            <DefaultRepositories
              size={size}
              data={data}
              totalDiskUsage={totalDiskUsage}
              sponsoringCount={sponsoringCount}
              favoriteLicense={favoriteLicense}
            />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "repositories",
                size,
              })}
            />
            <TerminalRepositories
              data={data}
              totalDiskUsage={totalDiskUsage}
              sponsoringCount={sponsoringCount}
              favoriteLicense={favoriteLicense}
            />
          </>
        }
      />
    </section>
  )
}

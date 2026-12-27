import React from "react"
import { FaList } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { useItemCascade, withCascade } from "../../../templates/animations"
import type { GridItemProps } from "../../../templates/types"
import { abbreviateNumber, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { listColumns, RepoName, Stars } from "./rows"
import type { GithubConfig, GithubData } from "../types"
import { ExternalLink } from "../../../utils/external-link"

interface StarListsProps {
  data: GithubData["starLists"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

/** Repositories a list's card draws: the first 5. */
export const shownRepositories = (list: NonNullable<GithubData["starLists"]>[number]): number =>
  Math.min(list.repositories.length, 5)

/** The list's name and its description, one line each; then a line per repository. */
const LIST_HEAD_HEIGHT = 22 + 18 + 6
const LIST_ROW_HEIGHT = 24
export const LIST_GAP = 16
export const starListHeight = (list: NonNullable<GithubData["starLists"]>[number]): number =>
  LIST_HEAD_HEIGHT + shownRepositories(list) * LIST_ROW_HEIGHT

const DefaultStarLists = ({
  data,
  max,
  size,
}: {
  data: GithubData["starLists"]
  max: number
  size: "half" | "full"
}) => {
  const cascade = useItemCascade(Math.min(data?.length ?? 0, max))
  if (!data || data.length === 0) {
    return <div className="text-default-muted text-sm">No star lists</div>
  }

  return (
    <div
      className={withCascade("grid w-full", cascade)}
      style={{
        gridTemplateColumns: `repeat(${listColumns(size)}, minmax(0, 1fr))`,
        columnGap: 32,
        rowGap: LIST_GAP,
        marginTop: 4,
        ...cascade?.style,
      }}
    >
      {data.slice(0, max).map((list, index) => (
        <div key={index} className="flex flex-col min-w-0">
          <p className="flex items-baseline gap-3 overflow-hidden" style={{ lineHeight: "22px", height: 22 }}>
            <span className="flex-1 truncate font-semibold text-default-text" style={{ fontSize: 15 }}>
              {list.name}
            </span>
            <span className="flex-shrink-0 text-default-muted" style={{ fontSize: 13 }}>
              {list.totalCount} {list.totalCount === 1 ? "repository" : "repositories"}
            </span>
          </p>
          <p
            className="truncate text-default-muted"
            style={{ fontSize: 13, lineHeight: "18px", height: 18, marginBottom: 6 }}
          >
            {list.description}
          </p>
          {list.repositories.slice(0, 5).map((repo, repoIndex) => (
            <ExternalLink
              key={repoIndex}
              href={repo.url}
              className="flex items-center gap-3 min-w-0"
              style={{ height: LIST_ROW_HEIGHT, fontSize: 14 }}
            >
              <span className="flex-1 truncate font-medium text-default-text">
                <RepoName name={repo.nameWithOwner} />
              </span>
              <Stars count={repo.stargazerCount} />
            </ExternalLink>
          ))}
        </div>
      ))}
    </div>
  )
}

export function GithubStarLists({ data, config, style, size }: StarListsProps): React.ReactElement {
  const title = config.star_lists_title ?? "Star Lists"
  const hideTitle = config.star_lists_hide_title ?? false
  const max = config.star_lists_max ?? 5

  if (!data || data.length === 0) {
    return <></>
  }

  const lists = data.slice(0, max)

  const gridData: GridItemProps[] = lists.map((list) => ({
    title: list.name,
    subtitle: list.description || undefined,
    value: `${abbreviateNumber(list.totalCount)} ${nounFor(list.totalCount, "repo")}`,
  }))

  return (
    <section id="github-star-lists">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaList />} />}
            <DefaultStarLists data={data} max={max} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "star_lists",
                size,
              })}
            />
            <TerminalGrid data={gridData} rightText="List" centerText="Description" leftText="Repos" />
          </>
        }
      />
    </section>
  )
}

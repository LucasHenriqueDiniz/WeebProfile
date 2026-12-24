import React from "react"
import { FaCode } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"
import { listColumns, More, Rows, Stars, TextRow } from "./rows"

const DefaultGists = ({
  data,
  maxGists,
  size,
}: {
  data: NonNullable<GithubData["gists"]>
  maxGists: number
  size: "half" | "full"
}) => (
  <div style={{ marginTop: 4 }}>
    <Rows columns={listColumns(size)}>
      {data.nodes.slice(0, maxGists).map((gist, index) => (
        <TextRow
          key={index}
          href={gist.url}
          title={gist.name}
          end={
            gist.stargazerCount > 0 ? (
              <Stars count={gist.stargazerCount} />
            ) : (
              <span className="flex-shrink-0 text-default-muted" style={{ fontSize: 13 }}>
                {gist.files.length} {gist.files.length === 1 ? "file" : "files"}
              </span>
            )
          }
          detail={
            <span className="truncate">{gist.description || gist.files.map((file) => file.name).join(", ")}</span>
          }
        />
      ))}
    </Rows>
    {data.totalCount > maxGists && (
      <More>
        +{data.totalCount - maxGists} more {data.totalCount - maxGists === 1 ? "gist" : "gists"}
      </More>
    )}
  </div>
)

const TerminalGists = ({ data, maxGists }: { data: NonNullable<GithubData["gists"]>; maxGists: number }) => {
  const gistsToShow = data.nodes.slice(0, maxGists)

  const gridData = gistsToShow.map((gist) => ({
    title: gist.name,
    subtitle: gist.description || undefined,
    value: `${gist.files.length} file${gist.files.length > 1 ? "s" : ""}${gist.stargazerCount > 0 ? ` ⭐ ${gist.stargazerCount}` : ""}`,
  }))

  return (
    <>
      <TerminalGrid data={gridData} rightText="Gist" leftText="Info" />
      {data.totalCount > maxGists && (
        <div className="text-terminal-muted text-sm text-center mt-2">+{data.totalCount - maxGists} more</div>
      )}
    </>
  )
}

interface GistsProps {
  data: GithubData["gists"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

export function GithubGists({ data, config, style, size }: GistsProps): React.ReactElement {
  if (!data || data.totalCount === 0) {
    return <></>
  }

  const title = (config.gists_title ?? "<qnt> Gists").replace("<qnt>", abbreviateNumber(data.totalCount))
  const hideTitle = config.gists_hide_title ?? false
  const maxGists = config.gists_max ?? 10

  return (
    <section id="github-gists">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaCode />} />}
            <DefaultGists data={data} maxGists={maxGists} size={size} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "gists",
                size,
              })}
            />
            <TerminalGists data={data} maxGists={maxGists} />
          </>
        }
      />
    </section>
  )
}

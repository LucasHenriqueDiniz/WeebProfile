import React from "react"
import { FaCode, FaFileCode } from "react-icons/fa"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { useItemCascade, withCascade } from "../../../templates/animations"
import { abbreviateNumber } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { GithubConfig, GithubData } from "../types"
import { ExternalLink } from "../../../utils/external-link"

const DefaultGists = ({ data, maxGists }: { data: NonNullable<GithubData["gists"]>; maxGists: number }) => {
  const gistsToShow = data.nodes.slice(0, maxGists)
  const cascade = useItemCascade(gistsToShow.length)

  return (
    <div className="github-gists">
      <div className={withCascade("flex flex-col gap-4", cascade)} style={cascade?.style}>
        {gistsToShow.map((gist, index) => (
          <ExternalLink
            key={index}
            href={gist.url}
            className="flex items-start gap-3 p-4 rounded-lg border border-default-border h-[120px]"
          >
            <div className="flex-shrink-0 mt-0.5">
              <div className="p-2 rounded-md bg-default-muted/10">
                <FaFileCode className="text-default-muted" size={18} />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              {/* One line, as the card is always 120 tall */}
              <div className="flex items-center gap-2 mb-1.5">
                <span className="font-semibold text-base text-default-text truncate">{gist.name}</span>
                {gist.stargazerCount > 0 && (
                  <div className="flex items-center gap-1 text-default-muted flex-shrink-0">
                    <span className="text-xs font-medium">
                      ⭐ <AnimatedNumber value={abbreviateNumber(gist.stargazerCount)} />
                    </span>
                  </div>
                )}
              </div>
              {/* The card is a fixed 120px: two lines of description, or one and the files under it. */}
              {gist.description && (
                <p
                  className={`text-sm text-default-muted ${gist.files.length > 0 ? "line-clamp-1" : "line-clamp-2"} mb-2.5 leading-relaxed`}
                >
                  {gist.description}
                </p>
              )}
              {gist.files.length > 0 && (
                <div className="flex gap-1.5">
                  {gist.files.slice(0, 3).map((file, fileIndex) => (
                    <span
                      key={fileIndex}
                      className="text-xs px-2 py-0.5 rounded-full font-medium bg-default-muted/10 text-default-text border border-default-border/50 truncate min-w-0"
                    >
                      {file.name}
                      {file.language && <span className="ml-1 text-default-muted/60">• {file.language}</span>}
                    </span>
                  ))}
                  {gist.files.length > 3 && (
                    <span className="text-xs text-default-muted px-2 py-0.5 whitespace-nowrap flex-shrink-0">
                      +{gist.files.length - 3} more
                    </span>
                  )}
                </div>
              )}
            </div>
          </ExternalLink>
        ))}
      </div>
      {data.totalCount > maxGists && (
        <div className="mt-3 text-center text-sm text-default-muted">
          +{data.totalCount - maxGists} more {data.totalCount - maxGists === 1 ? "gist" : "gists"}
        </div>
      )}
    </div>
  )
}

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
            <DefaultGists data={data} maxGists={maxGists} />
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

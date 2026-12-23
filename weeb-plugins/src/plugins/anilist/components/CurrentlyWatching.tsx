import React from "react"
import { FaPlay } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { CascadeGroup, useAnimations, useItemCascade, withCascade } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { AniListConfig, AniListWatchingEntry } from "../types"
import { ExternalLink } from "../../../utils/external-link"
import { anilistAnimeUrl } from "../services/anime-url"

interface CurrentlyWatchingProps {
  entries: AniListWatchingEntry[]
  config: AniListConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
}

/** Mantido em sincronia com calculateHeight em index.tsx. */
export const WATCHING_ROW_HEIGHT = 56
export const WATCHING_ROW_GAP = 8

/** Séries em exibição não têm total; "12/?" é o que o AniList mostra nesse caso. */
const formatProgress = (entry: AniListWatchingEntry) =>
  `${entry.progress}/${entry.totalEpisodes === null ? "?" : entry.totalEpisodes}`

export function CurrentlyWatching({
  entries,
  config,
  style = "default",
  size = "half",
}: CurrentlyWatchingProps): React.ReactElement {
  const shown = (entries ?? []).slice(0, config.currently_watching_max ?? 5)
  const cascade = useItemCascade(shown.length)
  const bar = useAnimations() ? " weeb-bar" : ""

  // A lista pode ser privada, e nesse caso a API devolve vazio. A seção some em vez
  // de mostrar um bloco sem conteúdo -- e calculateHeight devolve zero para a mesma
  // entrada, que é a invariante verificada em calculate-height.test.ts.
  if (!entries || entries.length === 0) return <></>

  const hideTitle = config.currently_watching_hide_title === true || config.currently_watching_hide_title === "true"
  const title = config.currently_watching_title || "Currently Watching"

  return (
    <section id="anilist-currently-watching">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-3 half:gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaPlay />} />}
            <div
              className={withCascade("flex flex-col", cascade)}
              style={{ gap: `${WATCHING_ROW_GAP}px`, ...cascade?.style }}
            >
              {shown.map((entry) => (
                <ExternalLink
                  key={entry.id}
                  href={anilistAnimeUrl(entry.id)}
                  className="flex items-center gap-3 w-full"
                  style={{ height: WATCHING_ROW_HEIGHT }}
                >
                  {entry.cover && (
                    <img
                      src={entry.cover}
                      alt={entry.title}
                      className="object-cover rounded flex-shrink-0"
                      style={{ width: "40px", height: `${WATCHING_ROW_HEIGHT}px` }}
                    />
                  )}
                  <div className="flex flex-col min-w-0 flex-1">
                    <p className="flex items-baseline gap-3" style={{ lineHeight: "22px" }}>
                      <span className="flex-1 truncate font-semibold text-default-text" style={{ fontSize: 15 }}>
                        {entry.title}
                      </span>
                      <span
                        className="flex-shrink-0 whitespace-nowrap font-medium text-default-muted tabular-nums"
                        style={{ fontSize: 13 }}
                      >
                        {entry.totalEpisodes === null
                          ? `episode ${entry.progress.toLocaleString("en-US")}`
                          : `${entry.progress} of ${entry.totalEpisodes}`}
                      </span>
                    </p>
                    {/* Still airing with no announced end: the bar has no share to show, so it fades out. */}
                    <span
                      className="block w-full overflow-hidden rounded-full bg-default-15"
                      style={{ height: 6, marginTop: 8 }}
                    >
                      <span
                        className={`block h-full rounded-full${bar}`}
                        style={
                          entry.totalEpisodes === null
                            ? { background: "linear-gradient(to right, var(--default-color-highlight), transparent)" }
                            : {
                                width: `${Math.min(100, (entry.progress / Math.max(1, entry.totalEpisodes)) * 100)}%`,
                                background: "var(--default-color-highlight)",
                              }
                        }
                      />
                    </span>
                  </div>
                </ExternalLink>
              ))}
            </div>
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand command={getPseudoCommands({ plugin: "anilist", section: "currently_watching", size })} />
            <CascadeGroup count={shown.length}>
              {shown.map((entry) => (
                <TerminalLineWithDots
                  key={entry.id}
                  href={anilistAnimeUrl(entry.id)}
                  title={entry.title}
                  value={formatProgress(entry)}
                />
              ))}
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}

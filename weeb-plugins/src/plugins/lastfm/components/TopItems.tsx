import React from "react"
import type { IconType } from "react-icons"
import { DefaultGrid } from "../../../templates/Default/DefaultGrid"
import { DefaultImageGrid } from "../../../templates/Default/DefaultImageGrid"
import { MediaRows } from "../../../templates/Default/MediaRows"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { TerminalList } from "../../../templates/Terminal/TerminalList"
import TerminalTree from "../../../templates/Terminal/TerminalTree"
import type { GridItemProps, ListItemProps, TerminalLineProps } from "../../../templates/types"
import { CascadeGroup } from "../../../templates/animations"
import { abbreviateNumber, nounFor } from "../../../utils/number"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { LASTFM_SOURCE, type MusicSource } from "../source"
import { EmptyLine } from "./EmptyLine"

interface TopItem {
  image?: string | null
  artist?: string
  totalPlays?: string
  album?: string
  plays?: string
  track?: string
}

interface TopItemsProps {
  data: TopItem[]
  interval?: string
  config: {
    max?: number
    title?: string
    hide_title?: boolean
    hide_intervals?: boolean
  }
  style?: "default" | "terminal"
  size?: "half" | "full"
  displayStyle: "grid" | "list" | "default"
  /** The section's name in the terminal command, and in its id after the plugin's. */
  section: string
  sectionName: string
  icon: IconType
  terminalLabels: {
    rightText: string
    centerText?: string
    leftText: string
  }
  // Função para mapear item para GridItemProps
  mapToGridItem: (item: TopItem) => GridItemProps
  // Função para mapear item para ListItemProps
  mapToListItem: (item: TopItem) => ListItemProps
  source?: MusicSource
}

/** "1 play", "2.3K plays": what a grid and a terminal list say of an item. */
export function shownPlays(plays = "0"): string {
  const shown = abbreviateNumber(plays || "0")
  return `${shown} ${nounFor(shown, "play")}`
}

export function TopItems({
  data,
  interval,
  config,
  style = "default",
  size = "half",
  displayStyle,
  section,
  sectionName,
  icon: Icon,
  terminalLabels,
  mapToGridItem,
  mapToListItem,
  source = LASTFM_SOURCE,
}: TopItemsProps): React.ReactElement {
  const emptyText = data?.length ? undefined : source.emptyText?.top
  if (!data || (data.length === 0 && !emptyText)) {
    return <></>
  }

  const sectionId = `${source.plugin}-${section}`

  const title = config.title || sectionName
  const hideTitle = config.hide_title || false
  const hideIntervals = config.hide_intervals || false
  const finalInterval = interval
  const maxItems = config.max || 5

  // Limitar dados
  const limitedData = data.length > maxItems ? data.slice(0, maxItems) : data

  // Preparar dados para cada estilo
  const gridItems: GridItemProps[] = limitedData.map(mapToGridItem)
  const listItems: ListItemProps[] = limitedData.map(mapToListItem)
  const terminalListItems: TerminalLineProps[] = listItems.map((item) => ({
    right: typeof item.right === "string" ? item.right : String(item.right || ""),
    left: typeof item.left === "string" ? item.left : String(item.left || ""),
  }))

  // Renderizar baseado no displayStyle. With nothing to list, the three are one line of text.
  if (displayStyle === "list" || emptyText) {
    return (
      <section id={sectionId}>
        <RenderBasedOnStyle
          style={style}
          defaultComponent={
            <div className="flex flex-col gap-2">
              {!hideTitle && (
                <DefaultTitle title={title} subtitle={hideIntervals ? undefined : finalInterval} icon={<Icon />} />
              )}
              {emptyText ? (
                <EmptyLine text={emptyText} style={style} />
              ) : (
                <MediaRows
                  rows={limitedData.map((item) => {
                    const { title: name, image, value } = mapToGridItem(item)
                    // The artist of an album or a track
                    return { title: name, image, subtitle: mapToListItem(item).center, meta: value }
                  })}
                />
              )}
            </div>
          }
          terminalComponent={
            <>
              <TerminalCommand
                command={getPseudoCommands({
                  plugin: source.plugin,
                  section,
                  period: finalInterval,
                  limit: maxItems,
                  size,
                })}
              />
              {emptyText ? (
                <EmptyLine text={emptyText} style={style} />
              ) : (
                <CascadeGroup count={terminalListItems.length}>
                  <TerminalList data={terminalListItems} />
                </CascadeGroup>
              )}
            </>
          }
        />
      </section>
    )
  }

  if (displayStyle === "grid") {
    return (
      <section id={sectionId}>
        <RenderBasedOnStyle
          style={style}
          defaultComponent={
            <div className="flex flex-col gap-2">
              {!hideTitle && (
                <DefaultTitle title={title} subtitle={hideIntervals ? undefined : finalInterval} icon={<Icon />} />
              )}
              <DefaultImageGrid data={gridItems} />
            </div>
          }
          terminalComponent={
            <>
              <TerminalCommand
                command={getPseudoCommands({
                  plugin: source.plugin,
                  section,
                  period: finalInterval,
                  limit: maxItems,
                  size,
                })}
              />
              <TerminalGrid
                data={gridItems}
                rightText={terminalLabels.rightText}
                centerText={terminalLabels.centerText}
                leftText={terminalLabels.leftText}
              />
            </>
          }
        />
      </section>
    )
  }

  // displayStyle === 'default'
  return (
    <section id={sectionId}>
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="flex flex-col gap-2">
            {!hideTitle && (
              <DefaultTitle title={title} subtitle={hideIntervals ? undefined : finalInterval} icon={<Icon />} />
            )}
            <DefaultGrid data={gridItems} size={size} />
          </div>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: source.plugin,
                section,
                period: finalInterval,
                limit: maxItems,
                size,
              })}
            />
            {/* The tree's title and its items sit straight in the section, one block under the other. */}
            <CascadeGroup count={gridItems.length + 1}>
              <TerminalTree data={gridItems} title={title} />
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}

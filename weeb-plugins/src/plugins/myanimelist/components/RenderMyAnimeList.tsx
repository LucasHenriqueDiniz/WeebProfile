import React from "react"
import { CustomSection } from "../../shared/custom/CustomSection"
import { customDrawing } from "../../shared/custom/source"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { myAnimeListCustom } from "../custom"
import type { MyAnimeListConfig, MyAnimeListData } from "../types"
import { FavoritesList } from "./FavoritesList"
import { LastUpdates } from "./LastUpdates"
import { SimpleStatistics } from "./SimpleStatistics"
import { Statistics } from "./Statistics"
import { StatisticsHorizontalBar } from "./StatisticsHorizontalBar"

interface RenderMyAnimeListProps {
  config: MyAnimeListConfig
  data: MyAnimeListData
  style?: "default" | "terminal"
  size?: "half" | "full"
  hideTerminalEmojis?: boolean
}

export function RenderMyAnimeList({
  config,
  data,
  style = "default",
  size = "half",
  hideTerminalEmojis = false,
}: RenderMyAnimeListProps): React.ReactElement {
  if (!config.enabled || !config.sections || config.sections.length === 0) {
    return <></>
  }

  const sections = config.sections

  // Renderizar cada seção solicitada
  const renderedSections = sections.map((section) => {
    switch (section) {
      case "statistics":
        return (
          <Statistics
            key="statistics"
            data={data.statistics}
            config={config}
            style={style}
            size={size}
            hideTerminalEmojis={hideTerminalEmojis}
          />
        )
      case "last_activity":
        if (data.lastActivityStatus === "unavailable") return null
        return (
          <LastUpdates
            key="last_activity"
            data={data.last_updated}
            config={config}
            style={style}
            size={size}
            hideTerminalEmojis={hideTerminalEmojis}
          />
        )
      case "statistics_simple":
        return (
          <SimpleStatistics
            key="statistics_simple"
            data={data.statistics}
            config={config}
            style={style}
            size={size}
            hideTerminalEmojis={hideTerminalEmojis}
          />
        )
      case "anime_bar":
        return (
          <StatisticsHorizontalBar
            key="anime_bar"
            data={data.statistics.anime}
            config={config}
            style={style}
            size={size}
            isAnime={true}
          />
        )
      case "manga_bar":
        return (
          <StatisticsHorizontalBar
            key="manga_bar"
            data={data.statistics.manga}
            config={config}
            style={style}
            size={size}
            isAnime={false}
          />
        )
      case "anime_favorites":
        return (
          <FavoritesList
            key="anime_favorites"
            data={data.favorites_full.anime}
            type="anime"
            config={config}
            style={style}
            size={size}
            listStyle={config.anime_favorites_list_style || "detailed"}
          />
        )
      case "manga_favorites":
        return (
          <FavoritesList
            key="manga_favorites"
            data={data.favorites_full.manga}
            type="manga"
            config={config}
            style={style}
            size={size}
            listStyle={config.manga_favorites_list_style || "detailed"}
          />
        )
      case "people_favorites":
        return (
          <FavoritesList
            key="people_favorites"
            data={data.favorites.people}
            type="people"
            config={config}
            style={style}
            size={size}
            listStyle={config.people_favorites_list_style || "simple"}
          />
        )
      case "character_favorites":
        return (
          <FavoritesList
            key="character_favorites"
            data={data.favorites.characters}
            type="characters"
            config={config}
            style={style}
            size={size}
            listStyle={config.character_favorites_list_style || "simple"}
          />
        )
      case "custom":
        return (
          <CustomSection
            key="custom"
            plugin="myanimelist"
            drawing={customDrawing("myanimelist", myAnimeListCustom, { ...config, size }, data)}
            style={style}
          />
        )
      default:
        return (
          <div key={section} className="text-muted">
            MyAnimeList Section &quot;{section}&quot; - Coming Soon
          </div>
        )
    }
  })

  return (
    <RenderBasedOnStyle
      style={style}
      defaultComponent={<>{renderedSections}</>}
      terminalComponent={<>{renderedSections}</>}
      wrapTerminalBody={true}
    />
  )
}

/** The enabled sections, in the order the card lists them. */

import React from "react"
import {
  GiBattleGear,
  GiCrossroad,
  GiHistogram,
  GiScrollUnfurled,
  GiStarMedal,
  GiSwordsEmblem,
  GiTrophyCup,
} from "react-icons/gi"
import { nounFor } from "../../../utils/number"
import { SECTION_IDS, resolveOptions, type ResolvedOptions, type SectionId, type Size } from "../options"
import { TERMINAL_STAT_COLUMNS, sectionBody } from "../sections"
import { wantedImages } from "../services/images"
import { ROLE_LABEL, lastMatchLines, minutes, rankedLines } from "../terminal-lines"
import type { LeagueOfLegendsConfig, LeagueOfLegendsData, QueueFilter } from "../types"
import { bestRows, historyRows, lastMatch, masteryRows, matchesOf, roleRows, statTiles } from "../views"
import { Champions, bestEntries, masteryEntries, type ChampionEntry } from "./Champions"
import { Section, ago, pictureVars } from "./common"
import { History, LastMatch } from "./Matches"
import { Averages, Roles } from "./Numbers"
import { Ranked } from "./Ranked"
import { ChampionLines, Lines, MatchLines } from "./Terminal"

const ICONS: Record<SectionId, React.ReactElement> = {
  ranked: <GiSwordsEmblem />,
  mastery: <GiStarMedal />,
  best_champions: <GiTrophyCup />,
  last_match: <GiBattleGear />,
  match_history: <GiScrollUnfurled />,
  stats: <GiHistogram />,
  roles: <GiCrossroad />,
}

const COMMANDS: Record<SectionId, string> = {
  ranked: "rank",
  mastery: "mastery",
  best_champions: "best",
  last_match: "last",
  match_history: "history",
  stats: "stats",
  roles: "roles",
}

const QUEUE_WORDS: Record<QueueFilter, string> = {
  ranked: "ranked ",
  solo: "solo/duo ",
  flex: "flex ",
  normal: "normal ",
  aram: "ARAM ",
  all: "",
}

/** "20 ranked games": what a section's numbers were counted over. */
function sample(data: LeagueOfLegendsData, queue: QueueFilter, limit: number): string {
  const games = matchesOf(data, queue, limit).length
  return `${games} ${QUEUE_WORDS[queue]}${nounFor(games, "game")}`
}

function subtitle(id: SectionId, data: LeagueOfLegendsData, options: ResolvedOptions): string | undefined {
  if (id === "best_champions") return sample(data, options.best.queue, options.best.matches)
  if (id === "stats") return sample(data, options.stats.queue, options.stats.matches)
  if (id === "roles") return sample(data, options.roles.queue, options.roles.matches)
  return undefined
}

const championLines = (entries: ChampionEntry[]) =>
  entries.map((entry) => ({
    champion: entry.champion,
    share: entry.share,
    value: entry.value,
    detail: entry.short,
  }))

function body(id: SectionId, data: LeagueOfLegendsData, options: ResolvedOptions, size: Size): React.ReactNode {
  const terminal = options.style === "terminal"
  switch (id) {
    case "ranked":
      return terminal ? (
        <Lines data={data} lines={rankedLines(data, options)} />
      ) : (
        <Ranked data={data} options={options} size={size} />
      )
    case "mastery":
    case "best_champions": {
      const mastery = id === "mastery"
      const entries = mastery ? masteryEntries(data, masteryRows(data, options)) : bestEntries(bestRows(data, options))
      return terminal ? (
        <ChampionLines data={data} rows={championLines(entries)} />
      ) : (
        <Champions
          data={data}
          entries={entries}
          kind={mastery ? "mastery" : "best"}
          style={mastery ? options.mastery.style : options.best.style}
          size={size}
        />
      )
    }
    case "last_match": {
      const match = lastMatch(data, options)!
      return terminal ? (
        <Lines data={data} lines={lastMatchLines(match)} />
      ) : (
        <LastMatch data={data} match={match} style={options.lastMatch.style} size={size} />
      )
    }
    case "match_history": {
      const matches = historyRows(data, options)
      return terminal ? (
        <MatchLines
          data={data}
          rows={matches.map((match) => ({
            champion: match.champion,
            win: match.win,
            score: `${match.kills}/${match.deaths}/${match.assists}`,
            detail: `${match.cs}cs ${minutes(match.duration)} ${ago(match.endedAt)}`,
          }))}
        />
      ) : (
        <History data={data} matches={matches} style={options.history.style} size={size} />
      )
    }
    case "stats": {
      const tiles = statTiles(data, options)
      return terminal ? (
        <Lines data={data} lines={tiles} columns={TERMINAL_STAT_COLUMNS[size]} />
      ) : (
        <Averages tiles={tiles} size={size} />
      )
    }
    case "roles": {
      const rows = roleRows(data, options)
      return terminal ? (
        <Lines
          data={data}
          lines={rows.map((row) => ({
            label: ROLE_LABEL[row.role],
            value: `${row.games} ${nounFor(row.games, "game")}, ${row.winRate}% won`,
            bar: row.share,
          }))}
        />
      ) : (
        <Roles rows={rows} />
      )
    }
  }
}

export function RenderLeagueOfLegends({
  config,
  data,
  size,
}: {
  config: LeagueOfLegendsConfig
  data: LeagueOfLegendsData
  size: Size
}): React.ReactElement {
  const options = resolveOptions(config)
  const ids = (config.sections ?? []).filter((id): id is SectionId => (SECTION_IDS as readonly string[]).includes(id))
  return (
    <>
      {ids.map((id) => {
        // Exactly the sections calculateHeight counts: one with nothing to draw is left out.
        if (sectionBody(id, data, options, size) === null) return null
        return (
          <Section
            key={id}
            id={`league-of-legends-${id.replace(/_/g, "-")}`}
            style={options.style}
            title={options.title(id)}
            subtitle={subtitle(id, data, options)}
            hideTitle={options.hideTitle(id)}
            icon={ICONS[id]}
            command={`lol ${COMMANDS[id]} ${data.riotId.name}#${data.riotId.tag}`}
            vars={pictureVars(data, wantedImages(data, options, [id]))}
          >
            {body(id, data, options, size)}
          </Section>
        )
      })}
    </>
  )
}

import React from "react"
import {
  FaBan,
  FaBook,
  FaBrain,
  FaCalendar,
  FaDumbbell,
  FaExclamationTriangle,
  FaFire,
  FaFutbol,
  FaGem,
  FaGhost,
  FaHashtag,
  FaHatCowboy,
  FaHeart,
  FaHeart as FaHeartTag,
  FaKiss,
  FaLaugh,
  FaLeaf,
  FaMagic,
  FaMap,
  FaMask,
  FaMusic,
  FaRobot,
  FaRocket,
  FaSearch,
  FaStar,
  FaTrophy,
  FaUtensilSpoon,
  FaVideo,
} from "react-icons/fa"
import { GoDotFill } from "react-icons/go"
import { DEFAULT_FAVORITES_MAX } from "../constants"
import { PORTRAIT_GAP, PORTRAIT_NAME_HEIGHT, portraitLayout } from "../portrait-layout"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { type MediaRow, MediaRows } from "../../../templates/Default/MediaRows"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { CascadeGroup, useItemCascade, withCascade } from "../../../templates/animations"
import { ImageComponent } from "../../../utils/image"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { treatJapaneseName } from "../../../utils/string"
import { ExternalLink } from "../../../utils/external-link"
import { malFavoriteUrl } from "../services/favorite-url"
import { type FavoriteFields, favoriteFields, hasTerminalMetaRow, simpleMetaLine } from "./favorite-fields"
import type {
  BasicCharacterFavorite,
  BasicPeopleFavorite,
  FullAnimeFavorite,
  FullMangaFavorite,
  MyAnimeListConfig,
} from "../types"

type FavoriteType = "anime" | "manga" | "people" | "characters"
type ListStyle = "simple" | "compact" | "detailed" | "minimal" | "portraits"
type FavoriteData = FullAnimeFavorite[] | FullMangaFavorite[] | BasicCharacterFavorite[] | BasicPeopleFavorite[]

// Genre icon and color mapping
const GENRE_STYLES: Record<string, { icon: React.ReactElement; color: string }> = {
  Action: { icon: <FaDumbbell size={10} />, color: "#ef4444" },
  Adventure: { icon: <FaMap size={10} />, color: "#f59e0b" },
  Comedy: { icon: <FaLaugh size={10} />, color: "#eab308" },
  Drama: { icon: <FaMask size={10} />, color: "#8b5cf6" },
  Ecchi: { icon: <FaKiss size={10} />, color: "#ec4899" },
  Fantasy: { icon: <FaHatCowboy size={10} />, color: "#06b6d4" },
  Horror: { icon: <FaGhost size={10} />, color: "#7c3aed" },
  "Mahou Shoujo": { icon: <FaMagic size={10} />, color: "#a855f7" },
  Mecha: { icon: <FaRobot size={10} />, color: "#64748b" },
  Music: { icon: <FaMusic size={10} />, color: "#3b82f6" },
  Mystery: { icon: <FaSearch size={10} />, color: "#6366f1" },
  Psychological: { icon: <FaBrain size={10} />, color: "#8b5cf6" },
  Romance: { icon: <FaHeartTag size={10} />, color: "#f472b6" },
  "Sci-Fi": { icon: <FaRocket size={10} />, color: "#0ea5e9" },
  "Slice of Life": { icon: <FaLeaf size={10} />, color: "#10b981" },
  Sports: { icon: <FaFutbol size={10} />, color: "#22c55e" },
  Supernatural: { icon: <FaGem size={10} />, color: "#a855f7" },
  Thriller: { icon: <FaExclamationTriangle size={10} />, color: "#dc2626" },
  "Award Winning": { icon: <FaTrophy size={10} />, color: "#fbbf24" },
  Gourmet: { icon: <FaUtensilSpoon size={10} />, color: "#f97316" },
  "Boys Love": { icon: <FaHeartTag size={10} />, color: "#3b82f6" },
  "Girls Love": { icon: <FaHeartTag size={10} />, color: "#a855f7" },
  Erotica: { icon: <FaFire size={10} />, color: "#dc2626" },
  Hentai: { icon: <FaBan size={10} />, color: "#991b1b" },
  Suspense: { icon: <FaGhost size={10} />, color: "#7c2d12" },
  "Shoujo Ai": { icon: <FaHeartTag size={10} />, color: "#3b82f6" },
  "Shounen Ai": { icon: <FaHeartTag size={10} />, color: "#a855f7" },
  Yaoi: { icon: <FaHeartTag size={10} />, color: "#3b82f6" },
  Yuri: { icon: <FaHeartTag size={10} />, color: "#a855f7" },
  Harem: { icon: <FaHeartTag size={10} />, color: "#3b82f6" },
  Isekai: { icon: <FaHeartTag size={10} />, color: "#a855f7" },
  Magic: { icon: <FaHeartTag size={10} />, color: "#3b82f6" },
  "Martial Arts": { icon: <FaHeartTag size={10} />, color: "#a855f7" },
}

// Helper function to get genre style
function getGenreStyle(genreName: string): { icon: React.ReactElement; color: string } {
  return GENRE_STYLES[genreName] || { icon: <FaStar size={10} />, color: "var(--default-color-muted)" }
}

// Helper function to get status class for favorites
// Maps publication status to MAL status classes
function getFavoriteStatusClass(status: string): string {
  switch (status) {
    case "Finished Airing":
    case "Finished":
      return "completed"
    case "Currently Airing":
      return "watching"
    case "Publishing":
      return "reading"
    case "Not yet aired":
      return "plan-to-watch"
    case "Not yet published":
      return "plan-to-read"
    default:
      return "watching"
  }
}

// Enhanced genre tag component with icon and color
function EnhancedGenreTag({ genre }: { genre: string }): React.ReactElement {
  const style = getGenreStyle(genre)
  return (
    <span
      className="genre-tag text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-1 border-solid whitespace-nowrap max-w-full"
      style={{ backgroundColor: `${style.color}15`, color: style.color, borderColor: `${style.color}50` }}
    >
      <span className="flex" style={{ color: style.color }}>
        {style.icon}
      </span>
      <span className="truncate">{genre}</span>
    </span>
  )
}

/**
 * One terminal line of a detailed favorite: 20px in every engine. Left to the font, the
 * emoji line (⭐ 🎞️ 📚 📅) was 26px in Chrome and less in Firefox and WebKit, so a card
 * sized for Chrome had up to 10px of blank space a favorite in Safari (measured 18/11/2026).
 */
const TERMINAL_LINE: React.CSSProperties = { height: 20, lineHeight: "20px" }

function TerminalTag({ genre }: { genre: string }): React.ReactElement {
  return (
    <span className="genre-tag text-xs leading-4 px-1 rounded text-terminal-muted border border-solid border-terminal-muted truncate max-w-full">
      {genre}
    </span>
  )
}

interface FavoritesListProps {
  data: FavoriteData
  type: FavoriteType
  config: MyAnimeListConfig
  style: "default" | "terminal"
  size: "half" | "full"
  listStyle?: ListStyle
}

// ============================================================================
// SIMPLE STYLE - Image grid
// ============================================================================

function SimpleFavoriteImage({
  href,
  favorite,
  hideOverlay,
}: {
  href?: string
  favorite: FullAnimeFavorite | FullMangaFavorite | BasicCharacterFavorite | BasicPeopleFavorite
  hideOverlay: boolean
}): React.ReactElement {
  const imageUrl = favorite.image
  const title = "name" in favorite ? treatJapaneseName(favorite.name) : favorite.title

  return (
    <ExternalLink href={href} className="favorite-container relative">
      <ImageComponent
        url64={imageUrl}
        alt={title ?? "Name not found"}
        className="image-portrait"
        width={75}
        height={120}
      />
      {!hideOverlay && (
        <div className="favorite-overlay-simple">
          <span className="truncate whitespace-nowrap">{title}</span>
        </div>
      )}
    </ExternalLink>
  )
}

function RenderSimpleFavorites({
  data,
  type,
  hideOverlay,
}: {
  data: FavoriteData
  type: FavoriteType
  hideOverlay: boolean
  size: "half" | "full"
}): React.ReactElement {
  const cascade = useItemCascade(data.length)
  return (
    <div className={withCascade("grid grid-cols-10 half:grid-cols-5 gap-2", cascade)} style={cascade?.style}>
      {data.map((item, index) => (
        <SimpleFavoriteImage
          favorite={item}
          href={malFavoriteUrl(type, item.mal_id)}
          key={`simple-${item.mal_id}-${index}`}
          hideOverlay={hideOverlay}
        />
      ))}
    </div>
  )
}

// ============================================================================
// PORTRAITS STYLE - Characters and people
// ============================================================================

/** "Monkey D., Luffy" is "Monkey D." over "Luffy"; a name with no comma breaks at its first space. */
function nameLines(name: string): [string, string] {
  const at = name.indexOf(name.includes(",") ? "," : " ")
  return at < 0 ? [name, ""] : [name.slice(0, at).trim(), name.slice(at + 1).trim()]
}

/**
 * A character or a person is a face first: the portrait whole, the name under it on two lines
 * ("Senjougahara" / "Hitagi"). The simple grid covers the picture with it, on one line.
 */
function PortraitGrid({
  data,
  type,
  size,
}: {
  data: Array<BasicCharacterFavorite | BasicPeopleFavorite>
  type: "characters" | "people"
  size: "half" | "full"
}): React.ReactElement {
  const cascade = useItemCascade(data.length)
  const { columns, portraitHeight } = portraitLayout(data.length, size)
  return (
    <div
      className={withCascade("grid w-full", cascade)}
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gap: PORTRAIT_GAP,
        marginTop: 4,
        ...cascade?.style,
      }}
    >
      {data.map((item, index) => {
        const [first, rest] = nameLines(item.name)
        return (
          <ExternalLink
            key={`portrait-${item.mal_id}-${index}`}
            href={malFavoriteUrl(type, item.mal_id)}
            className="flex flex-col items-center min-w-0"
          >
            <span className="block w-full overflow-hidden rounded-lg" style={{ height: portraitHeight }}>
              <ImageComponent
                url64={item.image}
                alt={item.name}
                className="w-full h-full object-cover"
                width={75}
                height={112}
              />
            </span>
            <span
              className="w-full text-center font-medium text-default-text"
              style={{ fontSize: 12, lineHeight: "16px", height: PORTRAIT_NAME_HEIGHT, paddingTop: 6 }}
            >
              <span className="block truncate">{first}</span>
              {rest && <span className="block truncate text-default-muted">{rest}</span>}
            </span>
          </ExternalLink>
        )
      })}
    </div>
  )
}

// ============================================================================
// COMPACT STYLE - Compact list
// ============================================================================

/** An anime or manga on one short row: the place, the cover, the title over what it is, the score. */
function compactRow(favorite: FullAnimeFavorite | FullMangaFavorite, type: "anime" | "manga", index: number): MediaRow {
  const fields = favoriteFields(favorite, type)
  const count = fields.episodes ?? fields.chapters
  const unit = type === "anime" ? "episode" : "chapter"
  const details = [
    favorite.type?.trim() || null,
    count === null ? null : `${count.toLocaleString("en-US")} ${count === 1 ? unit : `${unit}s`}`,
    fields.year,
  ].filter((part) => part !== null)
  return {
    rank: index + 1,
    image: favorite.image,
    title: favorite.title,
    subtitle: details.join(" · "),
    meta: fields.score !== null && (
      <span className="flex items-center gap-1 font-semibold text-default-highlight">
        <FaStar size={12} className="text-default-highlight" /> {fields.score}
      </span>
    ),
    href: malFavoriteUrl(type, favorite.mal_id),
  }
}

function DefaultCompactFavorite({
  href,
  favorite,
  index,
}: {
  href?: string
  favorite: FullAnimeFavorite | FullMangaFavorite | BasicCharacterFavorite | BasicPeopleFavorite
  index: number
}): React.ReactElement {
  const img = favorite.image
  const name = "name" in favorite ? treatJapaneseName(favorite.name) : favorite.title

  return (
    <ExternalLink
      href={href}
      className="h-[50px] flex rounded-lg overflow-hidden border border-default-highlight-50 border-solid bg-default-surface/50 hover:bg-default-surface/80 transition-colors"
    >
      <div className="w-10 bg-default-highlight text-sm text-center text-white font-bold flex items-center justify-center text-default-surface flex-shrink-0">
        {index + 1}
      </div>
      <div className="flex items-center pl-3 pr-2 text-sm font-semibold truncate w-full text-default-text leading-none min-w-0">
        {name}
      </div>
      <div className="w-16 h-full overflow-hidden flex-shrink-0 rounded-r-lg">
        <ImageComponent url64={img} alt={name} className="image-square" width={64} height={64} />
      </div>
    </ExternalLink>
  )
}

function TerminalCompactFavorite({
  href,
  favorite,
  index,
}: {
  href?: string
  favorite: FullAnimeFavorite | FullMangaFavorite | BasicCharacterFavorite | BasicPeopleFavorite
  index: number
}): React.ReactElement {
  const name = "name" in favorite ? treatJapaneseName(favorite.name) : favorite.title

  return (
    // A fixed line: `sm-text` sets only the font size, and the inherited line-height drew the
    // row 16px in Chrome and 17 in Firefox and WebKit (10px past the card for ten favorites).
    <ExternalLink href={href} className="flex align-center sm-text gap-1" style={{ lineHeight: "16px" }}>
      <span className="text-terminal-raw">[{index + 1}]</span>
      <span className="text-terminal-warning md-2-text text-bold truncate no-underline">- {name}</span>
    </ExternalLink>
  )
}

// ============================================================================
// DETAILED STYLE - Complete list with summary
// ============================================================================

function DefaultDetailedFavorite({
  href,
  favorite,
  isHalf,
  type,
}: {
  href?: string
  favorite: FullAnimeFavorite | FullMangaFavorite
  isHalf: boolean
  type: "anime" | "manga"
}): React.ReactElement {
  const imageUrl = favorite.image
  const title = favorite.title
  const {
    score,
    popularity,
    episodes,
    chapters,
    year,
    status,
    genres: allGenres,
    synopsis,
  } = favoriteFields(favorite, type)
  const genres = isHalf ? allGenres.slice(0, 4) : allGenres

  return (
    <ExternalLink href={href} className="flex h-[120px] overflow-hidden gap-4">
      <div className="favorite-container">
        <ImageComponent url64={imageUrl} alt={title} className="image-portrait" width={75} height={120} />
      </div>
      <div className="w-full flex flex-col justify-between overflow-hidden">
        <span className="text-lg font-semibold truncate text-default-text leading-tight">{title}</span>
        <div className="flex gap-2 items-center">
          {score !== null && (
            <span className="text-default-highlight font-semibold flex items-center gap-1 text-[12px]">
              <FaStar className="text-default-highlight" size={14} /> {score}
            </span>
          )}
          {popularity !== null && (
            <span className="font-semibold flex items-center gap-1 text-[12px] text-default-muted">
              <FaHashtag size={14} className="text-default-highlight" />
              {popularity}
            </span>
          )}
          {episodes !== null && (
            <span className="font-semibold flex items-center gap-1 text-[12px] text-default-muted">
              <FaVideo size={14} className="text-default-highlight" />
              {episodes}
            </span>
          )}
          {chapters !== null && (
            <span className="font-semibold flex items-center gap-1 text-[12px] text-default-muted">
              <FaBook size={14} className="text-default-highlight" />
              {chapters}
            </span>
          )}
          {year !== null && (
            <span className="font-semibold flex items-center gap-1 text-[12px] text-default-muted">
              <FaCalendar size={14} className="text-default-highlight" />
              {year}
            </span>
          )}
          {status !== null && (
            <span
              className={`font-semibold flex items-center gap-1 text-[12px] text-mal-${getFavoriteStatusClass(status)} half:hidden`}
            >
              <GoDotFill size={14} className={`text-mal-${getFavoriteStatusClass(status)}`} />
              {status}
            </span>
          )}
        </div>
        {/* One line of whole tags: the ones that wrap are hidden. They used to shrink to "Rom…". */}
        {genres.length > 0 && (
          <div className="flex flex-wrap mt-0.5 gap-x-1 gap-y-2 overflow-hidden flex-shrink-0" style={{ height: 23 }}>
            {genres.map((genre) => (
              <EnhancedGenreTag key={genre} genre={genre} />
            ))}
          </div>
        )}
        {synopsis !== null && (
          <div className="w-full overflow-hidden mt-1">
            <span className="synopsis-text line-clamp-2 text-default-muted leading-tight">{synopsis}</span>
          </div>
        )}
      </div>
    </ExternalLink>
  )
}

/** The terminal row of numbers. Not drawn at all when every field in it is unknown. */
function TerminalMetaRow({ fields, isHalf }: { fields: FavoriteFields; isHalf: boolean }): React.ReactElement | null {
  if (!hasTerminalMetaRow(fields, isHalf)) return null
  const { score, popularity, episodes, chapters, year, status } = fields
  return (
    <div className="flex gap-4 items-baseline" style={TERMINAL_LINE}>
      {score !== null && <span className="text-default-muted font-bold truncate">⭐{score}</span>}
      {popularity !== null && <span className="text-default-muted font-bold truncate"># {popularity}</span>}
      {episodes !== null && <span className="text-default-muted font-bold truncate">🎞️ {episodes} EP&apos;s</span>}
      {chapters !== null && <span className="text-default-muted font-bold truncate">📚 {chapters} ch&apos;s</span>}
      {year !== null && <span className="text-default-muted font-bold truncate">📅 {year}</span>}
      {status !== null && !isHalf && (
        <span className={`text-mal-${getFavoriteStatusClass(status)} font-bold half:hidden truncate`}>● {status}</span>
      )}
    </div>
  )
}

function TerminalGenres({ genres }: { genres: string[] }): React.ReactElement | null {
  if (genres.length === 0) return null
  return (
    <div className="flex flex-wrap mt-1 gap-x-1 gap-y-2 overflow-hidden" style={TERMINAL_LINE}>
      {genres.map((genre) => (
        <TerminalTag genre={genre} key={genre} />
      ))}
    </div>
  )
}

function TerminalDetailedFavorite({
  href,
  favorite,
  isHalf,
  type,
}: {
  href?: string
  favorite: FullAnimeFavorite | FullMangaFavorite
  isHalf: boolean
  type: "anime" | "manga"
}): React.ReactElement {
  const fields = favoriteFields(favorite, type)

  return (
    <ExternalLink href={href} className="mt-[0.5rem]">
      <div className="text-terminal-warning truncate" style={TERMINAL_LINE}>
        * {favorite.title}
      </div>
      <TerminalMetaRow fields={fields} isHalf={isHalf} />
      <TerminalGenres genres={fields.genres} />
      {fields.synopsis !== null && (
        <div className="w-full overflow-hidden mt-2" style={TERMINAL_LINE}>
          {/* Not with `line-clamp-2`: Safari draws no "…" in a clamped box of a single line (issue #197). */}
          <span className="synopsis-text block truncate">{fields.synopsis}</span>
        </div>
      )}
    </ExternalLink>
  )
}

// ============================================================================
// MINIMAL STYLE - List without summary
// ============================================================================

function DefaultMinimalFavorite({
  href,
  favorite,
  isHalf,
  type,
}: {
  href?: string
  favorite: FullAnimeFavorite | FullMangaFavorite
  isHalf: boolean
  type: "anime" | "manga"
}): React.ReactElement {
  const imageUrl = favorite.image
  const title = favorite.title
  const { score, popularity, episodes, chapters, year, status, genres: allGenres } = favoriteFields(favorite, type)
  const genres = isHalf ? allGenres.slice(0, 4) : allGenres

  return (
    <ExternalLink href={href} className="flex h-[75px] overflow-hidden gap-2">
      <div className="image-square-container-75 h-full flex-shrink-0">
        <ImageComponent url64={imageUrl} alt={title} className="image-square" width={75} height={75} />
      </div>
      <div className="w-full flex flex-col justify-between overflow-hidden min-w-0">
        <span className="text-base font-semibold truncate text-default-text leading-tight">{title}</span>
        <div className="flex gap-1.5 items-baseline flex-wrap">
          {score !== null && (
            <span className="text-default-highlight font-semibold flex items-center gap-1 text-[12px]">
              <FaStar className="text-default-highlight" size={10} /> {score}
            </span>
          )}
          {popularity !== null && (
            <span className="font-semibold flex items-center gap-1 text-[12px] text-default-muted">
              <FaHashtag size={10} className="text-default-highlight" />
              {popularity}
            </span>
          )}
          {episodes !== null && (
            <span className="font-semibold flex items-center gap-1 text-[12px] text-default-muted">
              <FaVideo size={10} className="text-default-highlight" />
              {episodes}
            </span>
          )}
          {chapters !== null && (
            <span className="font-semibold flex items-center gap-1 text-[12px] text-default-muted">
              <FaBook size={10} className="text-default-highlight" />
              {chapters}
            </span>
          )}
          {year !== null && (
            <span className="font-semibold flex items-center gap-1 text-[12px] text-default-muted">
              <FaCalendar size={10} className="text-default-highlight" />
              {year}
            </span>
          )}
          {status !== null && (
            <span
              className={`font-semibold flex items-center gap-1 text-[12px] text-mal-${getFavoriteStatusClass(status)} half:hidden`}
            >
              <GoDotFill size={10} className={`text-mal-${getFavoriteStatusClass(status)}`} />
              {status}
            </span>
          )}
        </div>
        <div className="flex mt-0.5 gap-1 flex-nowrap">
          {genres.map((genre) => (
            <EnhancedGenreTag key={genre} genre={genre} />
          ))}
        </div>
      </div>
    </ExternalLink>
  )
}

function TerminalMinimalFavorite({
  href,
  favorite,
  isHalf,
  type,
}: {
  href?: string
  favorite: FullAnimeFavorite | FullMangaFavorite
  isHalf: boolean
  type: "anime" | "manga"
}): React.ReactElement {
  const fields = favoriteFields(favorite, type)

  return (
    <ExternalLink href={href} className="mt-[0.5rem]">
      <div className="text-terminal-warning truncate" style={TERMINAL_LINE}>
        * {favorite.title}
      </div>
      <TerminalMetaRow fields={fields} isHalf={isHalf} />
      <TerminalGenres genres={fields.genres} />
    </ExternalLink>
  )
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function FavoritesList({
  data,
  type,
  config,
  style,
  size,
  listStyle = "detailed",
}: FavoritesListProps): React.ReactElement {
  const items = Array.isArray(data) ? data : []

  // Limit based on configuration (default DEFAULT_FAVORITES_MAX)
  // Use specific max for section or fallback to favorites_max global or the plugin default
  let MAX_ITEMS = DEFAULT_FAVORITES_MAX
  if (type === "anime" && config.anime_favorites_max !== undefined) {
    MAX_ITEMS = config.anime_favorites_max
  } else if (type === "manga" && config.manga_favorites_max !== undefined) {
    MAX_ITEMS = config.manga_favorites_max
  } else if (type === "people" && config.people_favorites_max !== undefined) {
    MAX_ITEMS = config.people_favorites_max
  } else if (type === "characters" && config.character_favorites_max !== undefined) {
    MAX_ITEMS = config.character_favorites_max
  } else {
    MAX_ITEMS = config.favorites_max ?? DEFAULT_FAVORITES_MAX
  }
  const displayData = items.slice(0, MAX_ITEMS)
  const cascade = useItemCascade(displayData.length)
  // Tratamento seguro de dados vazios
  if (displayData.length === 0) {
    return <></>
  }

  // Get configurations based on type
  const getConfig = () => {
    switch (type) {
      case "anime":
        return {
          title: config.anime_favorites_title || "Anime Favorites",
          hideTitle: config.anime_favorites_hide_title ?? false,
          section: "anime_favorites",
        }
      case "manga":
        return {
          title: config.manga_favorites_title || "Manga Favorites",
          hideTitle: config.manga_favorites_hide_title ?? false,
          section: "manga_favorites",
        }
      case "people":
        return {
          title: config.people_favorites_title || "People Favorites",
          hideTitle: config.people_favorites_hide_title ?? false,
          section: "people_favorites",
        }
      case "characters":
        return {
          title: config.character_favorites_title || "Character Favorites",
          hideTitle: config.character_favorites_hide_title ?? false,
          section: "character_favorites",
        }
    }
  }

  const { title, hideTitle, section } = getConfig()
  const isHalf = size === "half"
  const hideOverlay = config.favorites_hide_overlay ?? false

  // Render based on list style
  const renderContent = () => {
    switch (listStyle) {
      case "simple":
        return (
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
            <RenderSimpleFavorites data={displayData} type={type} hideOverlay={hideOverlay} size={size} />
          </>
        )

      // Only characters and people have it (types.ts).
      case "portraits":
        return (
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
            <PortraitGrid
              data={displayData as Array<BasicCharacterFavorite | BasicPeopleFavorite>}
              type={type as "characters" | "people"}
              size={size}
            />
          </>
        )

      case "compact":
        if (type === "anime" || type === "manga") {
          return (
            <>
              {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
              <div style={{ marginTop: 4 }}>
                <MediaRows
                  cover="portrait"
                  rows={(displayData as Array<FullAnimeFavorite | FullMangaFavorite>).map((item, index) =>
                    compactRow(item, type, index)
                  )}
                />
              </div>
            </>
          )
        }
        return (
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
            <div className={withCascade("flex flex-col gap-1", cascade)} style={cascade?.style}>
              {displayData.map((item, index) => (
                <DefaultCompactFavorite
                  favorite={item}
                  href={malFavoriteUrl(type, item.mal_id)}
                  index={index}
                  key={`${type}-${item.mal_id}-${index}`}
                />
              ))}
            </div>
          </>
        )

      case "detailed":
        // Only anime and manga support detailed
        if (type !== "anime" && type !== "manga") {
          return (
            <>
              {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
              <div className={withCascade("flex flex-col gap-2", cascade)} style={cascade?.style}>
                {displayData.map((item, index) => (
                  <DefaultCompactFavorite
                    favorite={item}
                    href={malFavoriteUrl(type, item.mal_id)}
                    index={index}
                    key={`${type}-compact-fallback-${item.mal_id}-${index}`}
                  />
                ))}
              </div>
            </>
          )
        }
        return (
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
            <div className={withCascade("flex flex-col gap-3", cascade)} style={{ marginTop: 4, ...cascade?.style }}>
              {displayData.map((item, index) => (
                <DefaultDetailedFavorite
                  favorite={item as FullAnimeFavorite | FullMangaFavorite}
                  href={malFavoriteUrl(type, item.mal_id)}
                  isHalf={isHalf}
                  type={type}
                  key={`${type}-detailed-${item.mal_id}-${index}`}
                />
              ))}
            </div>
          </>
        )

      case "minimal":
        // Only anime and manga support minimal
        if (type !== "anime" && type !== "manga") {
          return (
            <>
              {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
              <div className={withCascade("flex flex-col gap-2", cascade)} style={cascade?.style}>
                {displayData.map((item, index) => (
                  <DefaultCompactFavorite
                    favorite={item}
                    href={malFavoriteUrl(type, item.mal_id)}
                    index={index}
                    key={`${type}-compact-${item.mal_id}-${index}`}
                  />
                ))}
              </div>
            </>
          )
        }
        return (
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaHeart />} />}
            <div className={withCascade("flex flex-col gap-2", cascade)} style={cascade?.style}>
              {displayData.map((item, index) => (
                <DefaultMinimalFavorite
                  favorite={item as FullAnimeFavorite | FullMangaFavorite}
                  href={malFavoriteUrl(type, item.mal_id)}
                  isHalf={isHalf}
                  type={type}
                  key={`${type}-minimal-${item.mal_id}-${index}`}
                />
              ))}
            </div>
          </>
        )
    }
  }

  const renderTerminalContent = () => {
    switch (listStyle) {
      case "simple":
        return (
          <>
            {!hideTitle && (
              <TerminalCommand
                command={getPseudoCommands({
                  plugin: "mal",
                  section: section,
                  limit: MAX_ITEMS,
                })}
              />
            )}
            <CascadeGroup count={displayData.length}>
              {displayData.map((item, index) => (
                <ExternalLink
                  className="block truncate"
                  href={malFavoriteUrl(type, item.mal_id)}
                  key={`${type}-simple-${item.mal_id}-${index}`}
                >
                  {/* 16px lines, as in TerminalCompactFavorite: 17 in Firefox and WebKit otherwise. */}
                  <p
                    className="sm-text font-semibold text-terminal-warning"
                    // A name has no second line, so it does not need the paragraph's margins.
                    style={{ lineHeight: "16px", ...("name" in item && { margin: "0 0 4px" }) }}
                  >
                    * {"name" in item ? treatJapaneseName(item.name) : item.title}
                  </p>
                  {"type" in item && simpleMetaLine(item) !== "" && (
                    <p
                      className="sm-text font-semibold text-overflow text-terminal-muted"
                      style={{ lineHeight: "16px" }}
                    >
                      ({simpleMetaLine(item)})
                    </p>
                  )}
                </ExternalLink>
              ))}
            </CascadeGroup>
          </>
        )

      // A terminal has no portraits: the numbered list of names.
      case "portraits":
      case "compact":
        return (
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "mal",
                section: section,
                limit: MAX_ITEMS,
              })}
            />
            <div className={withCascade("flex flex-col gap-1", cascade)} style={cascade?.style}>
              {displayData.map((item, index) => (
                <TerminalCompactFavorite
                  favorite={item}
                  href={malFavoriteUrl(type, item.mal_id)}
                  index={index}
                  key={`${type}-terminal-compact-${item.mal_id}-${index}`}
                />
              ))}
            </div>
          </>
        )

      case "detailed":
        // Only anime and manga support detailed
        if (type !== "anime" && type !== "manga") {
          return (
            <>
              <TerminalCommand
                command={getPseudoCommands({
                  plugin: "mal",
                  section: section,
                  limit: MAX_ITEMS,
                })}
              />
              <div className={withCascade("flex flex-col gap-1", cascade)} style={cascade?.style}>
                {displayData.map((item, index) => (
                  <TerminalCompactFavorite
                    favorite={item}
                    href={malFavoriteUrl(type, item.mal_id)}
                    index={index}
                    key={`${type}-terminal-compact-${item.mal_id}-${index}`}
                  />
                ))}
              </div>
            </>
          )
        }
        return (
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "mal",
                section: section,
                limit: MAX_ITEMS,
              })}
            />
            <CascadeGroup count={displayData.length}>
              {displayData.map((item, index) => (
                <TerminalDetailedFavorite
                  favorite={item as FullAnimeFavorite | FullMangaFavorite}
                  href={malFavoriteUrl(type, item.mal_id)}
                  isHalf={isHalf}
                  type={type}
                  key={`${type}-terminal-detailed-${item.mal_id}-${index}`}
                />
              ))}
            </CascadeGroup>
          </>
        )

      case "minimal":
        // Only anime and manga support minimal
        if (type !== "anime" && type !== "manga") {
          return (
            <>
              <TerminalCommand
                command={getPseudoCommands({
                  plugin: "mal",
                  section: section,
                  limit: MAX_ITEMS,
                })}
              />
              <div className={withCascade("flex flex-col gap-1", cascade)} style={cascade?.style}>
                {displayData.map((item, index) => (
                  <TerminalCompactFavorite
                    favorite={item}
                    href={malFavoriteUrl(type, item.mal_id)}
                    index={index}
                    key={`${type}-terminal-compact-${item.mal_id}-${index}`}
                  />
                ))}
              </div>
            </>
          )
        }
        return (
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "mal",
                section: section,
                limit: MAX_ITEMS,
              })}
            />
            <CascadeGroup count={displayData.length}>
              {displayData.map((item, index) => (
                <TerminalMinimalFavorite
                  favorite={item as FullAnimeFavorite | FullMangaFavorite}
                  href={malFavoriteUrl(type, item.mal_id)}
                  isHalf={isHalf}
                  type={type}
                  key={`${type}-terminal-minimal-${item.mal_id}-${index}`}
                />
              ))}
            </CascadeGroup>
          </>
        )
    }
  }

  return (
    <section
      id={`mal-${type === "anime" ? "default-favorites-anime" : type === "manga" ? "default-favorites-manga" : type === "people" ? "people-favorites" : "characters-favorites"}`}
    >
      <RenderBasedOnStyle
        defaultComponent={renderContent()}
        terminalComponent={renderTerminalContent()}
        style={style}
      />
    </section>
  )
}

/**
 * The rows the GitHub lists share: repositories, people and activity, each a fixed height, in
 * one column in a half card and two or three in a full one.
 *
 * Every list used to be a stack of 120px boxes whose border was never drawn (`border` without
 * `border-solid`), so ten starred repositories took 1440px of a README.
 */

import React from "react"
import { FaStar } from "react-icons/fa"
import { AnimatedNumber } from "../../../templates/AnimatedNumber"
import { useItemCascade, withCascade } from "../../../templates/animations"
import { ExternalLink } from "../../../utils/external-link"
import { ImageComponent } from "../../../utils/image"
import { abbreviateNumber } from "../../../utils/number"
import { randomColorWithString } from "../../../utils/string"

type Size = "half" | "full"

export const ROW_HEIGHT = 40
export const ROW_GAP = 12
/** "+N more" under a list. */
export const MORE_HEIGHT = 12 + 18

export const rowsHeight = (count: number, columns: number): number => {
  const rows = Math.ceil(count / columns)
  return rows === 0 ? 0 : rows * ROW_HEIGHT + (rows - 1) * ROW_GAP
}

/** Repositories, gists and activity: one column in half, two in full. */
export const listColumns = (size: Size): number => (size === "full" ? 2 : 1)
/** People: a face and a name need less room. */
export const peopleColumns = (size: Size): number => (size === "full" ? 3 : 2)

const line = (fontSize: number, lineHeight: number): React.CSSProperties => ({
  fontSize,
  lineHeight: `${lineHeight}px`,
})

export function Rows({ columns, children }: { columns: number; children: React.ReactNode }): React.ReactElement {
  const cascade = useItemCascade(React.Children.count(children))
  return (
    <div
      className={withCascade("grid w-full", cascade)}
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        gridAutoRows: ROW_HEIGHT,
        columnGap: 32,
        rowGap: ROW_GAP,
        ...cascade?.style,
      }}
    >
      {children}
    </div>
  )
}

export function More({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <p className="text-default-muted" style={{ ...line(13, 18), marginTop: 12 }}>
      {children}
    </p>
  )
}

/** "owner/" in the secondary color, so the repository's own name is what stands out. */
export function RepoName({ name }: { name: string }): React.ReactElement {
  const slash = name.indexOf("/")
  return (
    <>
      {slash > 0 && <span className="font-normal text-default-muted">{name.slice(0, slash + 1)}</span>}
      {name.slice(slash + 1)}
    </>
  )
}

/**
 * A repository's main language: the color GitHub gives it is only in the dot, and the name keeps
 * the theme's. Written in its own color, JavaScript was 1.35:1 on white and PowerShell 1.25:1 on
 * GitHub's dark page. The line around the dot keeps it visible where its color is the page's.
 */
export function LanguageDot({ language }: { language: { name: string; color: string | null } }): React.ReactElement {
  return (
    <span
      className="inline-block rounded-full flex-shrink-0"
      style={{
        width: 10,
        height: 10,
        backgroundColor: language.color ?? randomColorWithString(language.name),
        boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--default-color-default) 45%, transparent)",
      }}
    />
  )
}

export const Stars = ({ count }: { count: number }): React.ReactElement => (
  <span className="inline-flex items-center gap-1 flex-shrink-0 font-semibold text-default-text" style={line(14, 22)}>
    <FaStar className="text-yellow-500 fill-yellow-500" size={13} />
    <AnimatedNumber value={abbreviateNumber(count)} />
  </span>
)

/** A mark, a title with its number at the end of the line, and one line under it. */
export function TextRow({
  href,
  lead,
  title,
  end,
  detail,
}: {
  href?: string
  lead?: React.ReactNode
  title: React.ReactNode
  end?: React.ReactNode
  detail?: React.ReactNode
}): React.ReactElement {
  return (
    <ExternalLink href={href} className="flex items-start gap-3 min-w-0 overflow-hidden">
      {lead}
      <span className="flex flex-col flex-1 min-w-0">
        <span className="flex items-baseline gap-3">
          <span className="flex-1 truncate font-semibold text-default-text" style={line(15, 22)}>
            {title}
          </span>
          {end}
        </span>
        <span className="flex items-center gap-1.5 min-w-0 text-default-muted whitespace-nowrap" style={line(13, 18)}>
          {detail}
        </span>
      </span>
    </ExternalLink>
  )
}

interface Repository {
  name: string
  nameWithOwner?: string
  url?: string
  description?: string | null
  stargazerCount: number
  primaryLanguage?: { name: string; color: string | null } | null
}

/** A repository in two lines: name and stars, language and description. */
export function RepositoryRows({ repositories, size }: { repositories: Repository[]; size: Size }): React.ReactElement {
  return (
    <Rows columns={listColumns(size)}>
      {repositories.map((repo, index) => (
        <TextRow
          key={index}
          href={repo.url}
          title={<RepoName name={repo.nameWithOwner || repo.name} />}
          end={<Stars count={repo.stargazerCount} />}
          detail={
            <>
              {repo.primaryLanguage && <LanguageDot language={repo.primaryLanguage} />}
              <span className="truncate">{repo.description || repo.primaryLanguage?.name}</span>
            </>
          }
        />
      ))}
    </Rows>
  )
}

/** An avatar, a name and what they did or give. */
export function PersonRow({
  avatarUrl,
  login,
  name,
  detail,
}: {
  avatarUrl: string | null
  login: string
  name?: string | null
  detail?: React.ReactNode
}): React.ReactElement {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <span
        className="block flex-shrink-0 overflow-hidden rounded-full"
        style={{ width: ROW_HEIGHT, height: ROW_HEIGHT }}
      >
        <ImageComponent url64={avatarUrl} alt={login} width={40} height={40} className="w-full h-full object-cover" />
      </span>
      <span className="flex flex-col min-w-0">
        <span className="truncate font-semibold text-default-text" style={line(14, 20)}>
          {name || login}
        </span>
        {detail && (
          <span className="truncate text-default-muted" style={line(12, 16)}>
            {detail}
          </span>
        )}
      </span>
    </div>
  )
}

import React from "react"
import { FaUsers } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalGrid } from "../../../templates/Terminal/TerminalGrid"
import { useItemCascade, withCascade } from "../../../templates/animations"
import type { GridItemProps } from "../../../templates/types"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { ImageComponent } from "../../../utils/image"
import type { GithubConfig, GithubData } from "../types"
import { ExternalLink } from "../../../utils/external-link"

interface PeopleProps {
  data: GithubData["people"]
  config: GithubConfig
  style: "default" | "terminal"
  size: "half" | "full"
}

const DefaultPeople = ({ data, max }: { data: GithubData["people"]; max: number }) => {
  // The avatars and the "+N more" after them.
  const cascade = useItemCascade(data ? Math.min(data.nodes.length, max) + (data.totalCount > max ? 1 : 0) : 0)
  if (!data || data.nodes.length === 0) {
    return <div className="text-default-muted text-sm">No people found</div>
  }

  const people = data.nodes.slice(0, max)

  return (
    <div className={withCascade("flex flex-wrap gap-2", cascade)} style={cascade?.style}>
      {people.map((person, index) => (
        <ExternalLink
          key={index}
          href={`https://github.com/${person.login}`}
          // flex, not inline-block: the avatar on the text baseline added the font's descent
          // under it, a height that changed with the font.
          className="flex"
          title={person.name || person.login}
        >
          <ImageComponent
            url64={person.avatarUrl}
            alt={person.login}
            width={40}
            height={40}
            className="w-10 h-10 rounded-full hover:opacity-80 transition-opacity"
          />
        </ExternalLink>
      ))}
      {data.totalCount > max && (
        <div className="flex items-center ml-2 text-sm text-default-muted">+{data.totalCount - max} more</div>
      )}
    </div>
  )
}

export function GithubPeople({ data, config, style, size }: PeopleProps): React.ReactElement {
  const defaultTitle = config.people_type === "repository" ? "Repository People" : "Followers"
  const title = config.people_title ?? defaultTitle
  const hideTitle = config.people_hide_title ?? false
  const max = config.people_max ?? 10

  // Validação: se for tipo repository, precisa ter o repositório especificado
  if (config.people_type === "repository" && !config.people_repository) {
    return (
      <section id="github-people">
        <div className="text-default-error text-sm p-3 rounded-lg border border-default-error/20 bg-default-error/10">
          Error: Repository is required when people_type is &quot;repository&quot;
        </div>
      </section>
    )
  }

  if (!data || data.nodes.length === 0) {
    return <></>
  }

  // Adicionar contador ao título se for tipo profile e houver dados
  const displayTitle =
    config.people_type === "profile" && data.totalCount > 0 ? `${title} (+${data.totalCount})` : title

  const people = data.nodes.slice(0, max)

  // Followers and stargazers come with no contributions: a "Contributions" column was empty.
  const hasContributions = people.some((person) => person.contributions !== undefined)
  const gridData: GridItemProps[] = people.map((person) => ({
    title: person.name || person.login,
    value: hasContributions ? String(person.contributions ?? 0) : `@${person.login}`,
  }))

  return (
    <section id="github-people">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={displayTitle} icon={<FaUsers />} />}
            <DefaultPeople data={data} max={max} />
          </>
        }
        terminalComponent={
          <>
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "github",
                section: "people",
                size,
              })}
            />
            <TerminalGrid data={gridData} rightText="Person" leftText={hasContributions ? "Contributions" : "Login"} />
          </>
        }
      />
    </section>
  )
}

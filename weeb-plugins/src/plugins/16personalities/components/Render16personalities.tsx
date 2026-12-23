import React from "react"
import { FaBrain, FaExternalLinkAlt } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLineWithDots } from "../../../templates/Terminal/TerminalLineWithDots"
import { useItemCascade, withCascade } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import type { Personality16Config, Personality16Data } from "../types"
import { ExternalLink } from "../../../utils/external-link"

interface RenderPersonality16Props {
  config: Personality16Config
  data: Personality16Data
  style?: "default" | "terminal"
  size?: "half" | "full"
}

const DefaultPersonality = ({ data, config }: { data: Personality16Data; config: Personality16Config }) => {
  const showDescription = config.personality_show_description !== false
  const showLink = config.personality_show_link !== false
  // Type and name, description, link.
  const cascade = useItemCascade(1 + (showDescription ? 1 : 0) + (showLink ? 1 : 0))

  return (
    <div className={withCascade("flex flex-col gap-4", cascade)} style={cascade?.style}>
      {/* Tipo e Nome */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-default-muted/20">
          <FaBrain className="w-8 h-8 text-default-text" />
        </div>
        <div>
          <div className="text-2xl font-bold text-default-text">
            {data.type} - {data.name}
          </div>
          <div className="text-sm text-default-muted">
            {data.traits.E} • {data.traits.N} • {data.traits.F} • {data.traits.J}
          </div>
        </div>
      </div>

      {/* Description */}
      {showDescription && <p className="text-default-text text-sm leading-relaxed">{data.description}</p>}

      {/* Link */}
      {showLink && (
        <ExternalLink
          href={data.url}
          className="inline-flex items-center gap-2 text-sm text-default-link hover:text-default-link-hover transition-colors"
        >
          <FaExternalLinkAlt className="w-4 h-4" />
          <span>Learn more on 16Personalities</span>
        </ExternalLink>
      )}
    </div>
  )
}

/** The address as people read it: whole, it is wider than a half terminal and was cut mid-word. */
function shortUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/?([?#].*)?$/, "")
}

/**
 * Renderiza o plugin 16personalities
 */
export function RenderPersonality16({
  config,
  data,
  style = "default",
  size = "half",
}: RenderPersonality16Props): React.ReactElement {
  // Terminal: the two lines of the type block and the two of the description block.
  const lines = useItemCascade(2)
  if (!config.enabled || !config.sections || config.sections.length === 0) {
    return <></>
  }

  const title = config.personality_title || "Personality"
  const hideTitle = config.personality_hide_title || false
  const showDescription = config.personality_show_description !== false
  const showLink = config.personality_show_link !== false

  return (
    <section id="personality-16">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {!hideTitle && <DefaultTitle title={title} icon={<FaBrain />} />}
            <DefaultPersonality data={data} config={config} />
          </>
        }
        terminalComponent={
          <div className="flex flex-col gap-1">
            <TerminalCommand
              command={getPseudoCommands({
                plugin: "16personalities",
                section: "personality",
                type: data.type,
                size,
              })}
            />
            <div
              className={withCascade("px-1 py-0.5", lines)}
              style={{
                fontFamily: "monospace, 'Courier New', Courier, 'Lucida Console', Monaco, ui-monospace",
                fontSize: "0.875rem",
                lineHeight: "1.25rem",
                ...lines?.style,
              }}
            >
              <div className="text-terminal-warning font-semibold">
                {data.emoji} {data.type} - {data.name}
              </div>
              <div className="text-terminal-muted">
                {data.traits.E} • {data.traits.N} • {data.traits.F} • {data.traits.J}
              </div>
            </div>
            {showDescription && (
              <div
                className={withCascade("px-1 py-0.5", lines)}
                style={{
                  fontFamily: "monospace, 'Courier New', Courier, 'Lucida Console', Monaco, ui-monospace",
                  fontSize: "0.875rem",
                  lineHeight: "1.25rem",
                  ...lines?.style,
                }}
              >
                <div className="text-terminal-warning font-semibold mb-0.5">📝 Description</div>
                <div
                  className="text-terminal-muted whitespace-pre-wrap break-words"
                  style={{
                    fontFamily: "monospace, 'Courier New', Courier, 'Lucida Console', Monaco, ui-monospace",
                    fontSize: "0.875rem",
                    lineHeight: "1.25rem",
                  }}
                >
                  {data.description}
                </div>
              </div>
            )}
            {showLink && <TerminalLineWithDots title="🔗 Link" value={shortUrl(data.url)} href={data.url} />}
          </div>
        }
        wrapTerminalBody={true}
      />
    </section>
  )
}

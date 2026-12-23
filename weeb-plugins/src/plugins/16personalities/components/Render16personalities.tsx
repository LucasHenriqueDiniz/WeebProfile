import React from "react"
import { FaBrain } from "react-icons/fa"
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

export const PERSONALITY_TOP = 6
export const PERSONALITY_HEADER_HEIGHT = 62
export const PERSONALITY_GAP = 12

/** 16Personalities' own color for each group: analysts, diplomats, sentinels and explorers. */
function groupColor(type: string): string {
  if (type[1] === "N") return type[2] === "T" ? "#9a6fae" : "#33a474"
  return type[3] === "J" ? "#4298b4" : "#cf9a1f"
}

const DefaultPersonality = ({ data, config }: { data: Personality16Data; config: Personality16Config }) => {
  const showDescription = config.personality_show_description !== false
  const showLink = config.personality_show_link !== false
  const color = groupColor(data.type)
  // Type and name, description, link.
  const cascade = useItemCascade(1 + (showDescription ? 1 : 0) + (showLink ? 1 : 0))

  return (
    <div
      className={withCascade("flex flex-col", cascade)}
      style={{ gap: PERSONALITY_GAP, marginTop: PERSONALITY_TOP, ...cascade?.style }}
    >
      <div className="flex items-center gap-4" style={{ height: PERSONALITY_HEADER_HEIGHT }}>
        <div className="flex-1 min-w-0">
          <p className="font-bold" style={{ fontSize: 34, lineHeight: "38px", letterSpacing: "0.02em", color }}>
            {data.type}
          </p>
          <p className="truncate font-semibold text-default-text" style={{ fontSize: 15, lineHeight: "24px" }}>
            {data.name}
          </p>
        </div>
        {/* What each letter stands for. */}
        <div className="flex flex-shrink-0" style={{ gap: 6 }}>
          {[data.traits.E, data.traits.N, data.traits.F, data.traits.J].map((trait, index) => (
            <div
              key={trait}
              className="flex flex-col items-center justify-center rounded-lg"
              style={{ width: 62, height: PERSONALITY_HEADER_HEIGHT, background: `${color}1f` }}
            >
              <span className="font-bold" style={{ fontSize: 20, lineHeight: "28px", color }}>
                {data.type[index]}
              </span>
              {/* 10px: "Prospecting" is 65px wide at 11, past the tile. */}
              <span className="text-default-text" style={{ fontSize: 10, lineHeight: "16px" }}>
                {trait}
              </span>
            </div>
          ))}
        </div>
      </div>

      {showDescription && <p className="text-default-text text-sm leading-relaxed">{data.description}</p>}

      {showLink && (
        <ExternalLink href={data.url} className="text-default-muted" style={{ fontSize: 13, lineHeight: "18px" }}>
          {shortUrl(data.url)}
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

import React from "react"
import { FaGlobe } from "react-icons/fa"
import { DefaultTitle } from "../../../templates/Default/DefaultTitle"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"
import { TerminalCommand } from "../../../templates/Terminal/TerminalCommand"
import { TerminalLine } from "../../../templates/Terminal/TerminalLine"
import { CascadeGroup } from "../../../templates/animations"
import { getPseudoCommands } from "../../../utils/pseudo-commands"
import { cardWidthOf, type DrawnSite } from "../custom/draw"
import { DrawingRows } from "../custom/DrawingRows"
import { WebsitesFeatured } from "./WebsitesFeatured"
import { WebsitesGrid } from "./WebsitesGrid"
import { WebsitesList } from "./WebsitesList"
import type { WebsitesData, WebsitesNonEssentialConfig, WebsitesVariant } from "../types"

interface WebsitesProps {
  data: WebsitesData
  config: WebsitesNonEssentialConfig
  style?: "default" | "terminal"
  size?: "half" | "full"
  /** In the banner and pill styles, each site's drawing. */
  drawings?: DrawnSite[]
}

export function Websites({
  data,
  config,
  style = "default",
  size = "half",
  drawings,
}: WebsitesProps): React.ReactElement {
  const websites = data?.websites ?? []
  if (websites.length === 0) return <></>

  const hideTitle = config.websites_hide_title || false
  const title = config.websites_title || "Websites"
  const variant = (config.websites_variant || "grid") as WebsitesVariant
  const showThumbnail = config.websites_show_thumbnail !== false
  const showDescription = config.websites_show_description !== false

  const command = (
    <TerminalCommand
      command={getPseudoCommands({
        plugin: "websites",
        section: "websites",
        // In the editor the drawings are the person's sites, and the data a sample
        limit: drawings?.length ?? websites.length,
        size,
      })}
    />
  )

  if (drawings) {
    const rows = <DrawingRows sites={drawings} width={cardWidthOf(size)} style={style} />
    return (
      <section id="websites-showcase">
        <RenderBasedOnStyle
          style={style}
          defaultComponent={
            <div className="flex flex-col gap-2.5">
              {!hideTitle && <DefaultTitle title={title} icon={<FaGlobe />} />}
              {rows}
            </div>
          }
          terminalComponent={
            <>
              {command}
              {rows}
            </>
          }
        />
      </section>
    )
  }

  const defaultBody =
    variant === "list" ? (
      <WebsitesList websites={websites} size={size} showDescription={showDescription} />
    ) : variant === "featured" ? (
      <WebsitesFeatured
        websites={websites}
        size={size}
        showThumbnail={showThumbnail}
        showDescription={showDescription}
      />
    ) : (
      <WebsitesGrid websites={websites} size={size} showThumbnail={showThumbnail} showDescription={showDescription} />
    )

  return (
    <section id="websites-showcase">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <div className="w-full overflow-hidden flex flex-col gap-2.5">
            {!hideTitle && <DefaultTitle title={title} icon={<FaGlobe />} />}
            {defaultBody}
          </div>
        }
        terminalComponent={
          <>
            {command}
            {/* No terminal as três variantes colapsam numa lista só. TerminalLine
                é usado no lugar de TerminalGrid porque suas duas colunas truncam:
                a coluna de valor do grid é `whitespace-nowrap` e um domínio longo
                estoura a largura do card. */}
            <CascadeGroup count={websites.length}>
              {websites.map((site) => (
                <TerminalLine key={site.url} href={site.url} right={site.title} left={site.domain} />
              ))}
            </CascadeGroup>
          </>
        }
      />
    </section>
  )
}

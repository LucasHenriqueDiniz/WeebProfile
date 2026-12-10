/**
 * Main rendering component for the __TITLE__ plugin
 */

import React from "react"
import type { __PASCAL__Config, __PASCAL__Data } from "../types"
import { RenderBasedOnStyle } from "../../../templates/RenderBasedOnStyle"

interface Render__PASCAL__Props {
  config: __PASCAL__Config
  data: __PASCAL__Data
  style?: "default" | "terminal"
  size?: "half" | "full"
}

/**
 * Renders the __TITLE__ plugin
 */
export function Render__PASCAL__({
  config,
  data,
  style = "default",
  size = "half",
}: Render__PASCAL__Props): React.ReactElement {
  // If not enabled or no data, return empty
  if (!config.enabled || !data) {
    return <></>
  }

  return (
    <section id="__NAME__-plugin">
      <RenderBasedOnStyle
        style={style}
        defaultComponent={
          <>
            {/* Implement your default rendering here */}
            <div>__TITLE__ Plugin - Default Style</div>
          </>
        }
        terminalComponent={
          <>
            {/* Implement your terminal rendering here */}
            <div>__TITLE__ Plugin - Terminal Style</div>
          </>
        }
      />
    </section>
  )
}

import React from "react"
import { TerminalLine } from "../../../templates/Terminal/TerminalLine"

/** The `default` style's line. The terminal's is a TerminalLine, 16px. */
export const EMPTY_LINE_HEIGHT = 20

/** What a section says in place of its list when there is nothing to list. */
export function EmptyLine({ text, style }: { text: string; style: "default" | "terminal" }): React.ReactElement {
  if (style === "terminal") return <TerminalLine right={text} left="" className={{ right: "text-terminal-muted" }} />
  return (
    <div className="text-default-muted text-sm" style={{ lineHeight: `${EMPTY_LINE_HEIGHT}px` }}>
      {text}
    </div>
  )
}

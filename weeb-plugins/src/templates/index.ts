export { PluginStyles } from "./PluginStyles"
export { RenderBasedOnStyle } from "./RenderBasedOnStyle"
export {
  AnimationsProvider,
  useAnimations,
  animationTimeline,
  animationBaseStyle,
  animationStepStyle,
  animationTileStyle,
  sectionTail,
  ANIMATION_BUDGET_S,
  ANIMATION_TIMING,
  type AnimationTimeline,
} from "./animations"
export { AnimatedNumber } from "./AnimatedNumber"

// Default Templates
export { BigStats, BIG_STATS_HEIGHT, type BigStat } from "./Default/BigStats"
export { DefaultGrid } from "./Default/DefaultGrid"
export { DefaultImageGrid } from "./Default/DefaultImageGrid"
export { DefaultList } from "./Default/DefaultList"
export { StatisticRow, type StatisticsRowProps, type StatProps } from "./Default/DefaultStatRow"
export { LineRows, LINE_ROW_HEIGHT, type LineRow } from "./Default/LineRows"
export { StatPairs, statPairsHeight, type StatPair } from "./Default/StatPairs"
export { CountBars, countBarsHeight, type CountBarItem } from "./CountBars"
export { DefaultTitle } from "./Default/DefaultTitle"
export { HorizontalMultipleItemsBar } from "./Default/HorizontalMultipleItemsBar"

// Terminal Templates
export { TerminalBody } from "./Terminal/TerminalBody"
export { TerminalCommand } from "./Terminal/TerminalCommand"
export { TerminalGrid } from "./Terminal/TerminalGrid"
export { TerminalHeader, TERMINAL_HEADER_HEIGHT } from "./Terminal/TerminalHeader"
export { TerminalHorizontalMultipleItemsBar } from "./Terminal/TerminalHorizontalMultipleItemsBar"
export { TerminalLine } from "./Terminal/TerminalLine"
export { TerminalLineWithDots } from "./Terminal/TerminalLineWithDots"
export { TerminalList } from "./Terminal/TerminalList"
export { TerminalStatisticRow, type TerminalStatisticRowProps } from "./Terminal/TerminalStatisticRow"
export { default as TerminalTree } from "./Terminal/TerminalTree"

// Types
export type { GridItemProps, ListItemProps, TerminalLineProps } from "./types"

/** Which page is coming, for the loading screen to have its shape, and which bar is on top of it. */

export type Shape =
  | "home"
  | "plugins"
  | "templates"
  | "template"
  | "sign-in"
  | "cards"
  | "first-card"
  | "card"
  | "settings"
  | "editor"
  | "github"
  | "text"

export function shapeOf(pathname: string, hasCards = true): Shape {
  const [first = "", second, third] = pathname.split("/").filter(Boolean)
  switch (first) {
    case "":
      return "home"
    case "plugins":
      return "plugins"
    case "templates":
      return second ? "template" : "templates"
    case "login":
    case "signup":
      return "sign-in"
    case "dashboard":
      if (!second) return hasCards ? "cards" : "first-card"
      if (second === "new" || third === "edit") return "editor"
      if (second === "settings") return "settings"
      return second === "preview" ? "github" : "card"
    default:
      return "text"
  }
}

export type Bar = "site" | "panel" | "editor" | "none"

export function barOf(shape: Shape): Bar {
  switch (shape) {
    case "cards":
    case "first-card":
    case "card":
    case "settings":
      return "panel"
    case "editor":
      return "editor"
    case "github":
      return "none"
    default:
      return "site"
  }
}

/**
 * Which bars of the page before stay on screen, instead of being drawn again: the one on top is
 * the same on the site and on the panel, which on a phone has only the one at the bottom.
 */
export function barsKept(from: Bar | null, to: Bar) {
  const both = (bar: Bar) => from === bar && to === bar
  const onTop = (bar: Bar | null) => bar === "site" || bar === "panel"
  return { top: onTop(from) && onTop(to), phoneTop: both("site"), phoneBottom: both("panel") }
}

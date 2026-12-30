import { drawCustom, type DrawInput } from "./draw"

export const wrap = (body: string) => `<svg viewBox="0 0 10 5">${body}</svg>`

export const draw = (text: string, input: Partial<DrawInput> = {}) =>
  drawCustom({ text, values: {}, scope: "c_x", width: 415, ...input })

/** The drawing's own markup, without the root tag and the rule added to every drawing. */
export const inside = (body: string, input: Partial<DrawInput> = {}) =>
  draw(wrap(body), input)
    .svg.replace(/^<svg[^>]*>/, "")
    .replace(/<style>@media \(prefers-reduced-motion[^<]*<\/style><\/svg>$/, "")

/** What a stylesheet comes out as. */
export const styled = (css: string) => /^<style>([\s\S]*)<\/style>$/.exec(inside(`<style>${css}</style>`))?.[1] ?? ""

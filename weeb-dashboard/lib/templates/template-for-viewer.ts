import { checkDrawing, DrawingError } from "@weeb/weeb-plugins/custom"
import { selfContainedCss } from "./template-css"
import { templateLayout, templateUiLayout, type TemplateLayout } from "./template-layout"

/**
 * Only the API uses this, which is why it is not in template-layout: that one is in the
 * wizard's store, and checking a drawing brings the whole filter with it.
 */

interface TemplateRow {
  userId: string
  svgId?: string | null
  customCss?: string | null
  pluginsConfig?: unknown
  uiConfig?: unknown
}

/**
 * The layout with each drawing checked again: the row may be older than the check on save.
 * One that fails stays behind with its fields and design, so whoever uses the template
 * gets the first design. An empty one, as in a list, has nothing to check.
 */
function checkedLayout(layout: TemplateLayout): TemplateLayout {
  for (const { sectionConfigs } of Object.values(layout)) {
    for (const [sectionId, options] of Object.entries(sectionConfigs)) {
      const drawing = options.custom_svg
      if (typeof drawing !== "string" || !drawing.trim()) continue
      try {
        options.custom_svg = checkDrawing(drawing).text
      } catch (error) {
        if (!(error instanceof DrawingError)) throw error
        delete options.custom_svg
        delete options.custom_fields
        delete options.custom_design
        if (Object.keys(options).length === 0) delete sectionConfigs[sectionId]
      }
    }
  }
  return layout
}

/**
 * A template row as the given viewer may see it. Its owner gets it whole; anyone else
 * gets the layout, without the author's Clerk id, the id of the SVG it was made from,
 * or anything typed into it. The CSS goes along only when it fetches nothing.
 */
export function templateForViewer<T extends TemplateRow>(
  template: T,
  viewerId: string | null
): T | Omit<T, "userId" | "svgId"> {
  if (viewerId !== null && template.userId === viewerId) return template

  const { userId: _author, svgId: _sourceSvg, ...shared } = template
  return {
    ...shared,
    customCss: selfContainedCss(template.customCss),
    pluginsConfig: checkedLayout(templateLayout(template.pluginsConfig)),
    uiConfig: templateUiLayout(template.uiConfig),
  }
}

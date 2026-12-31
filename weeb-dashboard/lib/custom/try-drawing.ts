/** What has to pass before a drawing is stored: the check of the save routes, and drawing it with today's values. */
import {
  checkDrawing,
  drawCustom,
  type DrawingValues,
  type FieldValues,
  type RemovedPart,
} from "@weeb/weeb-plugins/custom"

export interface TriedDrawing {
  /** The text to store: what was given, without what a README cannot have. */
  text: string
  removed: RemovedPart[]
}

/** Throws the `DrawingError` of a drawing that cannot be read or drawn. */
export function tryDrawing(
  text: string,
  { values, fields, scope, width }: { values: DrawingValues; fields?: FieldValues; scope: string; width?: number }
): TriedDrawing {
  const checked = checkDrawing(text)
  drawCustom({ text: checked.text, values, fields, scope, width })
  return { text: checked.text, removed: checked.removed }
}

/**
 * The engine of the "Custom" section: an SVG with `{{variables}}`, filled and filtered. Pure
 * TypeScript, the same in the generator, the save routes and the editor.
 */
export { checkDrawing, type CheckedDrawing } from "./check"
export type { RemovedPart } from "./css-filter"
export { type CustomDrawing, drawCustom, type DrawInput } from "./draw"
export { DrawingError, type DrawingErrorCode } from "./drawing-error"
export * from "./limits"
export {
  type DrawingField,
  type DrawingFieldType,
  drawingFields,
  type DrawingItem,
  type DrawingUse,
  drawingUse,
  type DrawingValue,
  type DrawingValues,
  type FieldValues,
} from "./template"

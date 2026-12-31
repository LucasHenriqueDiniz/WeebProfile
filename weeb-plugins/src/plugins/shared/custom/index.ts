/**
 * The engine of the "Custom" section: an SVG with `{{variables}}`, filled and filtered. Pure
 * TypeScript, the same in the generator, the save routes and the editor.
 */
export { checkDrawing, type CheckedDrawing } from "./check"
export type { RemovedPart } from "./css-filter"
export { ink, luminance } from "./color"
export { type CustomDrawing, drawCustom, type DrawInput } from "./draw"
export { DrawingError, type DrawingErrorCode } from "./drawing-error"
export * from "./limits"
export { bakeFields, type DrawingTag, drawingTags, findDrawing, pictureFields, setFieldValue } from "./edit"
export {
  type DrawingField,
  type DrawingFieldType,
  drawingFields,
  type DrawingItem,
  type DrawingUse,
  drawingUse,
  type ReadDrawingUse,
  type DrawingValue,
  type DrawingValues,
  type FieldValues,
  type ListFields,
} from "./template"
export {
  chosenDrawing,
  CUSTOM_SECTION,
  type CustomDesign,
  customDrawing,
  drawingGap,
  drawsOwn,
  fieldsOf,
  isOnlyDrawings,
  mayHavePhoneVersion,
  phoneDrawing,
  type DrawnSection,
  EVERYTHING,
  itemsToFetch,
  MAX_DRAWN_ITEMS,
  type CustomOptions,
  type CustomSource,
  withCustomData,
} from "./source"
export { TERMINAL_COLORS } from "./terminal-colors"
// A picture given to a setting. From here, so that who checks one does not bring every plugin along
export { MAX_ITEM_IMAGE_BYTES, validImageDataUri } from "../../../utils/image-data-uri"

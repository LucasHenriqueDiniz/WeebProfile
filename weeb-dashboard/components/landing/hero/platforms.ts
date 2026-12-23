import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { pluginMeta } from "@/lib/plugins/use-plugin-text"

export const platformName = (id: string) => pluginMeta(id)?.displayName ?? id

export const stickerColour = (id: string) => {
  const category = pluginMeta(id)?.category
  return category ? CATEGORY_STYLE[category].sticker : "bg-muted"
}

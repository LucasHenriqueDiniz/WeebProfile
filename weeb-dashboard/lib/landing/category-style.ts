import type { PluginCategory } from "@weeb/weeb-plugins/plugins/metadata"

/**
 * A category's colours: `sticker` is the solid pastel of its icon tiles, `page` the paler one
 * behind its cards. An entry for each one, required by the type.
 */
export const CATEGORY_STYLE: Record<PluginCategory, { sticker: string; page: string }> = {
  coding: {
    sticker: "bg-violet-300",
    page: "bg-cat-coding",
  },
  music: {
    sticker: "bg-pink-300",
    page: "bg-cat-music",
  },
  anime: {
    sticker: "bg-cyan-300",
    page: "bg-cat-anime",
  },
  gaming: {
    sticker: "bg-emerald-300",
    page: "bg-cat-gaming",
  },
  profile: {
    sticker: "bg-sky-300",
    page: "bg-cat-profile",
  },
  fitness: {
    sticker: "bg-orange-300",
    page: "bg-cat-fitness",
  },
  languages: {
    sticker: "bg-lime-300",
    page: "bg-cat-languages",
  },
  repository: {
    sticker: "bg-amber-300",
    page: "bg-cat-repository",
  },
}

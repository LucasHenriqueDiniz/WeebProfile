/**
 * Centralized metadata for all plugins
 * 
 * This file serves as a single index of all available plugins,
 * their sections, configurations and options. When a new plugin is added,
 * it must be registered here to appear automatically everywhere.
 * 
 * ⚠️  THIS FILE IS AUTO-GENERATED - DO NOT EDIT MANUALLY ⚠️
 * 
 * To update this file:
 * 1. Edit the plugin.metadata.ts file in each plugin directory
 * 2. Run: pnpm tsx scripts/generate-metadata.ts
 */

import { PLUGIN_CATEGORIES, isPluginCategory, type PluginCategory } from "./categories"

export { PLUGIN_CATEGORIES }
export type { PluginCategory }

/**
 * I18n key map for translatable fields
 */
export interface I18nKeyMap {
  label?: string
  description?: string
  tooltip?: string
  placeholder?: string
  defaultValue?: string // For string editables only
  options?: Record<string, string> // For select options
}

/**
 * Metadata for an essential configuration key (API key, token, etc)
 */
export interface EssentialConfigKeyMetadata {
  key: string
  label: string
  type: "text" | "password"
  placeholder?: string
  description?: string
  helpUrl?: string // Direct link to create/get token (e.g., https://github.com/settings/personal-access-tokens/new)
  docKey?: string // Key for future documentation (e.g., "github.pat")
  i18nKey?: {
    label?: string
    placeholder?: string
    description?: string
  }
}

/**
 * One field of an item inside an "object-array" config option
 */
export interface ObjectArrayItemField {
  key: string
  label: string
  type: "string" | "boolean" | "number" | "select" | "image"
  placeholder?: string
  description?: string
  required?: boolean
  options?: { value: string; label: string }[]
  i18nKey?: Pick<I18nKeyMap, "label" | "placeholder" | "description" | "options">
}

/**
 * Configuration option for a section
 */
export interface SectionConfigOption {
  key: string
  label: string
  type: "number" | "boolean" | "string" | "select" | "array" | "object-array" | "image" | "drawing" | "drawing-fields"
  defaultValue?: any
  min?: number
  max?: number
  step?: number
  description?: string
  placeholder?: string
  required?: boolean
  tooltip?: string
  options?: { value: string; label: string }[]
  /** Shape of each item when type === "object-array" */
  itemFields?: ObjectArrayItemField[]
  /** Maximum number of items when type === "object-array" */
  maxItems?: number
  i18nKey?: I18nKeyMap
}

/**
 * Available section of a plugin
 */
export interface PluginSection {
  id: string
  name: string
  description?: string
  i18nKey?: {
    name: string
    description?: string
  }
  configOptions?: SectionConfigOption[]
}

/**
 * Complete metadata of a plugin
 */
export interface PluginMetadata {
  name: string
  displayName: string
  description: string
  category: PluginCategory
  icon: string // Name of lucide-react icon (e.g., "Github", "Music", "BookOpen")
  requiredFields: string[]
  essentialConfigKeys: string[] // Kept for compatibility, but use essentialConfigKeysMetadata
  essentialConfigKeysMetadata: EssentialConfigKeyMetadata[] // Complete metadata of essential keys
  sections: PluginSection[]
  globalConfigOptions?: SectionConfigOption[] // Global configuration options (apply to all sections)
  exampleConfig?: Record<string, any>
  i18nKey?: {
    displayName: string
    description: string
  }
}

/**
 * Metadata de todos os plugins disponíveis
 * 
 * Usa `satisfies` para garantir type safety completo sem perder inferência de tipos
 * 
 * ⚠️  AUTO-GENERATED - DO NOT EDIT MANUALLY ⚠️
 */
export const PLUGINS_METADATA = {
  ["16personalities"]: {
    name: "16personalities",
    displayName: "16Personalities",
    description: "Display your 16Personalities type with emoji and link",
    category: "profile",
    icon: "UserCircle",
    requiredFields: ["personality_url"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "personality",
        name: "Personality",
        description: "Display your 16Personalities personality type",
        i18nKey: {
          name: "plugins.16personalities.sections.personality.name",
          description: "plugins.16personalities.sections.personality.description"
        },
        configOptions: [
        {
          key: "personality_url",
          label: "16Personalities Result URL",
          type: "string",
          defaultValue: "",
          description: "Paste your 16Personalities test result URL to automatically detect your type",
          placeholder: "https://www.16personalities.com/br/resultados/enfj-t/m/...",
          required: true,
          tooltip: "Paste the full URL from your 16Personalities test results page. The plugin will automatically extract your personality type from the URL.",
          i18nKey: {
            label: "plugins.16personalities.sections.personality.config.personality_url.label",
            description: "plugins.16personalities.sections.personality.config.personality_url.description",
            tooltip: "plugins.16personalities.sections.personality.config.personality_url.tooltip",
            placeholder: "plugins.16personalities.sections.personality.config.personality_url.placeholder"
          }
        },
        {
          key: "personality_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.16personalities.sections.personality.config.personality_hide_title.label"
          }
        },
        {
          key: "personality_title",
          label: "Title",
          type: "string",
          defaultValue: "Personality",
          i18nKey: {
            label: "plugins.16personalities.sections.personality.config.personality_title.label",
            defaultValue: "plugins.16personalities.sections.personality.config.personality_title.defaultValue"
          }
        },
        {
          key: "personality_show_description",
          label: "Show description",
          type: "boolean",
          defaultValue: true,
          description: "Show a short description of the personality type",
          i18nKey: {
            label: "plugins.16personalities.sections.personality.config.personality_show_description.label",
            description: "plugins.16personalities.sections.personality.config.personality_show_description.description"
          }
        },
        {
          key: "personality_show_link",
          label: "Show link",
          type: "boolean",
          defaultValue: true,
          description: "Show link to the personality type page on 16Personalities",
          i18nKey: {
            label: "plugins.16personalities.sections.personality.config.personality_show_link.label",
            description: "plugins.16personalities.sections.personality.config.personality_show_link.description"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.16personalities.displayName",
      description: "plugins.16personalities.description"
    },
    exampleConfig: {
      "enabled": true,
      "sections": [
        "personality"
      ],
      "personality_url": "https://www.16personalities.com/br/resultados/enfj-t/m/example"
    },
  },

  about: {
    name: "about",
    displayName: "About me",
    description: "An intro in the style of neofetch and link badges, from what you type in. Nothing to connect",
    category: "profile",
    icon: "IdCard",
    requiredFields: [],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "neofetch",
        name: "Neofetch intro",
        description: "Your picture next to a user@host title and the lines you write, like neofetch prints them",
        i18nKey: {
          name: "plugins.about.sections.neofetch.name",
          description: "plugins.about.sections.neofetch.description"
        },
        configOptions: [
        {
          key: "neofetch_title",
          label: "Title",
          type: "string",
          defaultValue: "",
          description: "Shown as user@host, like a terminal prompt",
          tooltip: "The part before the @ and the part after it are drawn in the theme's accent color. Without an @, the whole title is.",
          i18nKey: {
            label: "plugins.about.sections.neofetch.config.neofetch_title.label",
            description: "plugins.about.sections.neofetch.config.neofetch_title.description",
            tooltip: "plugins.about.sections.neofetch.config.neofetch_title.tooltip"
          }
        },
        {
          key: "neofetch_fields",
          label: "Lines",
          type: "object-array",
          defaultValue: [],
          description: "Up to 10 lines of Label: value",
          tooltip: "Each line is a label and its value, such as Location: Brazil or Stack: TypeScript · React. A value too long for the card ends in an ellipsis.",
          itemFields: [
            {
              key: "label",
              label: "Label",
              type: "string",
              placeholder: "Location",
              required: true,
              i18nKey: {
                "label": "plugins.about.sections.neofetch.config.neofetch_fields.items.label.label",
                "placeholder": "plugins.about.sections.neofetch.config.neofetch_fields.items.label.placeholder"
              }
            },
            {
              key: "value",
              label: "Value",
              type: "string",
              placeholder: "Brazil",
              required: true,
              i18nKey: {
                "label": "plugins.about.sections.neofetch.config.neofetch_fields.items.value.label",
                "placeholder": "plugins.about.sections.neofetch.config.neofetch_fields.items.value.placeholder"
              }
            }
          ],
          maxItems: 10,
          i18nKey: {
            label: "plugins.about.sections.neofetch.config.neofetch_fields.label",
            description: "plugins.about.sections.neofetch.config.neofetch_fields.description",
            tooltip: "plugins.about.sections.neofetch.config.neofetch_fields.tooltip"
          }
        },
        {
          key: "neofetch_picture",
          label: "Picture",
          type: "select",
          defaultValue: "custom",
          description: "Where the picture next to the lines comes from",
          options: [
            { value: "custom", label: "My image (upload one or paste a URL)" },
            { value: "github", label: "My GitHub avatar" },
            { value: "none", label: "No picture" }
          ],
          i18nKey: {
            label: "plugins.about.sections.neofetch.config.neofetch_picture.label",
            description: "plugins.about.sections.neofetch.config.neofetch_picture.description",
            options: {
              "custom": "plugins.about.sections.neofetch.config.neofetch_picture.options.custom",
              "github": "plugins.about.sections.neofetch.config.neofetch_picture.options.github",
              "none": "plugins.about.sections.neofetch.config.neofetch_picture.options.none"
            }
          }
        },
        {
          key: "neofetch_image",
          label: "Image",
          type: "image",
          defaultValue: "",
          description: "Upload a PNG, JPEG or WebP, or paste an https:// address. Used with My image.",
          tooltip: "An uploaded image is kept in the card itself, so it needs no address of its own; a large one is shrunk to 384px first. An address is downloaded once per generation and embedded, because a README cannot load images from inside an image.",
          i18nKey: {
            label: "plugins.about.sections.neofetch.config.neofetch_image.label",
            description: "plugins.about.sections.neofetch.config.neofetch_image.description",
            tooltip: "plugins.about.sections.neofetch.config.neofetch_image.tooltip"
          }
        },
        {
          key: "neofetch_github_user",
          label: "GitHub username",
          type: "string",
          defaultValue: "",
          description: "Whose avatar to show. Used with My GitHub avatar.",
          i18nKey: {
            label: "plugins.about.sections.neofetch.config.neofetch_github_user.label",
            description: "plugins.about.sections.neofetch.config.neofetch_github_user.description"
          }
        },
        {
          key: "neofetch_show_palette",
          label: "Show color palette",
          type: "boolean",
          defaultValue: true,
          tooltip: "A row of the card theme's colors under the lines, like the color blocks neofetch prints.",
          i18nKey: {
            label: "plugins.about.sections.neofetch.config.neofetch_show_palette.label",
            tooltip: "plugins.about.sections.neofetch.config.neofetch_show_palette.tooltip"
          }
        },
        {
          key: "neofetch_show_cursor",
          label: "Show prompt at the end",
          type: "boolean",
          defaultValue: true,
          tooltip: "Terminal style only: a last prompt with a block cursor, which blinks when animations are on.",
          i18nKey: {
            label: "plugins.about.sections.neofetch.config.neofetch_show_cursor.label",
            tooltip: "plugins.about.sections.neofetch.config.neofetch_show_cursor.tooltip"
          }
        }
        ]
      },
      {
        id: "links",
        name: "Link badges",
        description: "A row of buttons for your site, profiles and email. Each one can also be its own image and link",
        i18nKey: {
          name: "plugins.about.sections.links.name",
          description: "plugins.about.sections.links.description"
        },
        configOptions: [
        {
          key: "links_items",
          label: "Links",
          type: "object-array",
          defaultValue: [],
          description: "Up to 8 links. Only the address is required.",
          tooltip: "An address can be a site (https://… or just example.com) or an email (you@example.com). The icon and the text are picked from the address unless you choose them.",
          itemFields: [
            {
              key: "url",
              label: "Address",
              type: "string",
              placeholder: "https://my-site.dev or you@example.com",
              required: true,
              i18nKey: {
                "label": "plugins.about.sections.links.config.links_items.items.url.label",
                "placeholder": "plugins.about.sections.links.config.links_items.items.url.placeholder"
              }
            },
            {
              key: "label",
              label: "Text",
              type: "string",
              placeholder: "LinkedIn",
              description: "Optional. Defaults to the site's name or domain.",
              i18nKey: {
                "label": "plugins.about.sections.links.config.links_items.items.label.label",
                "placeholder": "plugins.about.sections.links.config.links_items.items.label.placeholder",
                "description": "plugins.about.sections.links.config.links_items.items.label.description"
              }
            },
            {
              key: "icon",
              label: "Icon",
              type: "select",
              options: [
                { value: "auto", label: "From the address" },
                { value: "website", label: "Website" },
                { value: "email", label: "Email" },
                { value: "github", label: "GitHub" },
                { value: "linkedin", label: "LinkedIn" },
                { value: "x", label: "X (Twitter)" },
                { value: "bluesky", label: "Bluesky" },
                { value: "mastodon", label: "Mastodon" },
                { value: "youtube", label: "YouTube" },
                { value: "twitch", label: "Twitch" },
                { value: "discord", label: "Discord" },
                { value: "instagram", label: "Instagram" },
                { value: "devto", label: "DEV" },
                { value: "medium", label: "Medium" },
                { value: "kofi", label: "Ko-fi" },
                { value: "rss", label: "RSS" }
              ],
              i18nKey: {
                "label": "plugins.about.sections.links.config.links_items.items.icon.label",
                "options": {
                  "auto": "plugins.about.sections.links.config.links_items.items.icon.options.auto",
                  "website": "plugins.about.sections.links.config.links_items.items.icon.options.website",
                  "email": "plugins.about.sections.links.config.links_items.items.icon.options.email",
                  "github": "plugins.about.sections.links.config.links_items.items.icon.options.github",
                  "linkedin": "plugins.about.sections.links.config.links_items.items.icon.options.linkedin",
                  "x": "plugins.about.sections.links.config.links_items.items.icon.options.x",
                  "bluesky": "plugins.about.sections.links.config.links_items.items.icon.options.bluesky",
                  "mastodon": "plugins.about.sections.links.config.links_items.items.icon.options.mastodon",
                  "youtube": "plugins.about.sections.links.config.links_items.items.icon.options.youtube",
                  "twitch": "plugins.about.sections.links.config.links_items.items.icon.options.twitch",
                  "discord": "plugins.about.sections.links.config.links_items.items.icon.options.discord",
                  "instagram": "plugins.about.sections.links.config.links_items.items.icon.options.instagram",
                  "devto": "plugins.about.sections.links.config.links_items.items.icon.options.devto",
                  "medium": "plugins.about.sections.links.config.links_items.items.icon.options.medium",
                  "kofi": "plugins.about.sections.links.config.links_items.items.icon.options.kofi",
                  "rss": "plugins.about.sections.links.config.links_items.items.icon.options.rss"
                }
              }
            }
          ],
          maxItems: 8,
          i18nKey: {
            label: "plugins.about.sections.links.config.links_items.label",
            description: "plugins.about.sections.links.config.links_items.description",
            tooltip: "plugins.about.sections.links.config.links_items.tooltip"
          }
        },
        {
          key: "links_brand_colors",
          label: "Brand colors",
          type: "boolean",
          defaultValue: true,
          tooltip: "Icons of known sites in their brand color (LinkedIn blue, YouTube red…). Off, every icon takes the theme's accent color.",
          i18nKey: {
            label: "plugins.about.sections.links.config.links_brand_colors.label",
            tooltip: "plugins.about.sections.links.config.links_brand_colors.tooltip"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.about.displayName",
      description: "plugins.about.description"
    },
    exampleConfig: {
      "enabled": true,
      "sections": [
        "neofetch",
        "links"
      ],
      "neofetch_title": "you@earth",
      "neofetch_fields": [
        {
          "label": "Location",
          "value": "Brazil"
        },
        {
          "label": "Stack",
          "value": "TypeScript · React · Cloudflare"
        }
      ],
      "links_items": [
        {
          "url": "https://my-site.dev"
        },
        {
          "url": "you@example.com"
        }
      ]
    },
  },

  anilist: {
    name: "anilist",
    displayName: "AniList",
    description: "Show your AniList anime and manga statistics",
    category: "anime",
    icon: "Tv",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "statistics",
        name: "Statistics",
        description: "Anime and manga counts, time watched and mean scores",
        i18nKey: {
          name: "plugins.anilist.sections.statistics.name",
          description: "plugins.anilist.sections.statistics.description"
        },
        configOptions: [
        {
          key: "statistics_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.anilist.sections.statistics.config.statistics_hide_title.label"
          }
        },
        {
          key: "statistics_title",
          label: "Title",
          type: "string",
          defaultValue: "AniList Statistics",
          i18nKey: {
            label: "plugins.anilist.sections.statistics.config.statistics_title.label",
            defaultValue: "plugins.anilist.sections.statistics.config.statistics_title.defaultValue"
          }
        },
        {
          key: "statistics_media",
          label: "Media",
          type: "select",
          defaultValue: "both",
          options: [
            { value: "both", label: "Anime and manga" },
            { value: "anime", label: "Anime only" },
            { value: "manga", label: "Manga only" }
          ],
          i18nKey: {
            label: "plugins.anilist.sections.statistics.config.statistics_media.label",
            options: {
              "both": "plugins.anilist.sections.statistics.config.statistics_media.options.both",
              "anime": "plugins.anilist.sections.statistics.config.statistics_media.options.anime",
              "manga": "plugins.anilist.sections.statistics.config.statistics_media.options.manga"
            }
          }
        }
        ]
      },
      {
        id: "favorites_anime",
        name: "Favorite Anime",
        description: "Cover grid of your favourited anime",
        i18nKey: {
          name: "plugins.anilist.sections.favorites_anime.name",
          description: "plugins.anilist.sections.favorites_anime.description"
        },
        configOptions: [
        {
          key: "favorites_anime_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.anilist.sections.favorites_anime.config.favorites_anime_hide_title.label"
          }
        },
        {
          key: "favorites_anime_title",
          label: "Title",
          type: "string",
          defaultValue: "Favorite Anime",
          i18nKey: {
            label: "plugins.anilist.sections.favorites_anime.config.favorites_anime_title.label",
            defaultValue: "plugins.anilist.sections.favorites_anime.config.favorites_anime_title.defaultValue"
          }
        },
        {
          key: "favorites_anime_max",
          label: "Max items",
          type: "number",
          defaultValue: 10,
          i18nKey: {
            label: "plugins.anilist.sections.favorites_anime.config.favorites_anime_max.label"
          }
        },
        {
          key: "favorites_anime_fill_width",
          label: "Fill the card width",
          type: "boolean",
          defaultValue: true,
          description: "On a full-width card, five to nine covers grow to fill the row",
          i18nKey: {
            label: "plugins.anilist.sections.favorites_anime.config.favorites_anime_fill_width.label",
            description: "plugins.anilist.sections.favorites_anime.config.favorites_anime_fill_width.description"
          }
        }
        ]
      },
      {
        id: "currently_watching",
        name: "Currently Watching",
        description: "In-progress anime with episode progress. Requires a public list.",
        i18nKey: {
          name: "plugins.anilist.sections.currently_watching.name",
          description: "plugins.anilist.sections.currently_watching.description"
        },
        configOptions: [
        {
          key: "currently_watching_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.anilist.sections.currently_watching.config.currently_watching_hide_title.label"
          }
        },
        {
          key: "currently_watching_title",
          label: "Title",
          type: "string",
          defaultValue: "Currently Watching",
          i18nKey: {
            label: "plugins.anilist.sections.currently_watching.config.currently_watching_title.label",
            defaultValue: "plugins.anilist.sections.currently_watching.config.currently_watching_title.defaultValue"
          }
        },
        {
          key: "currently_watching_max",
          label: "Max items",
          type: "number",
          defaultValue: 5,
          i18nKey: {
            label: "plugins.anilist.sections.currently_watching.config.currently_watching_max.label"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.anilist.displayName",
      description: "plugins.anilist.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "weebprofile",
      "sections": [
        "statistics",
        "favorites_anime"
      ]
    },
  },

  chess: {
    name: "chess",
    displayName: "Chess",
    description: "Show your Lichess or Chess.com profile, ratings, results and recent games",
    category: "gaming",
    icon: "Crown",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "profile",
        name: "Profile",
        description: "Avatar, title, name, country, join date and followers or play time",
        i18nKey: {
          name: "plugins.chess.sections.profile.name",
          description: "plugins.chess.sections.profile.description"
        },
        configOptions: [
        {
          key: "username",
          label: "Lichess or Chess.com profile",
          type: "string",
          defaultValue: "",
          description: "Your profile link (lichess.org/@/name or chess.com/member/name), or lichess:name / chess.com:name",
          placeholder: "lichess.org/@/thibault",
          required: true,
          tooltip: "The same username can belong to different people on the two sites, so the card needs to know which one. Copy the link from your profile page.",
          i18nKey: {
            label: "plugins.chess.sections.profile.config.username.label",
            description: "plugins.chess.sections.profile.config.username.description",
            tooltip: "plugins.chess.sections.profile.config.username.tooltip",
            placeholder: "plugins.chess.sections.profile.config.username.placeholder"
          }
        },
        {
          key: "profile_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.chess.sections.profile.config.profile_hide_title.label"
          }
        },
        {
          key: "profile_title",
          label: "Title",
          type: "string",
          defaultValue: "Chess Profile",
          i18nKey: {
            label: "plugins.chess.sections.profile.config.profile_title.label",
            defaultValue: "plugins.chess.sections.profile.config.profile_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "ratings",
        name: "Ratings",
        description: "Current and best rating per time control, and games played",
        i18nKey: {
          name: "plugins.chess.sections.ratings.name",
          description: "plugins.chess.sections.ratings.description"
        },
        configOptions: [
        {
          key: "ratings_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.chess.sections.ratings.config.ratings_hide_title.label"
          }
        },
        {
          key: "ratings_title",
          label: "Title",
          type: "string",
          defaultValue: "Chess Ratings",
          i18nKey: {
            label: "plugins.chess.sections.ratings.config.ratings_title.label",
            defaultValue: "plugins.chess.sections.ratings.config.ratings_title.defaultValue"
          }
        },
        {
          key: "ratings_show_best",
          label: "Show best rating",
          type: "boolean",
          defaultValue: true,
          description: "The highest rating reached in each time control",
          i18nKey: {
            label: "plugins.chess.sections.ratings.config.ratings_show_best.label",
            description: "plugins.chess.sections.ratings.config.ratings_show_best.description"
          }
        },
        {
          key: "ratings_show_puzzles",
          label: "Show puzzles",
          type: "boolean",
          defaultValue: true,
          tooltip: "Lichess gives the current puzzle rating; Chess.com only the highest.",
          i18nKey: {
            label: "plugins.chess.sections.ratings.config.ratings_show_puzzles.label",
            tooltip: "plugins.chess.sections.ratings.config.ratings_show_puzzles.tooltip"
          }
        },
        {
          key: "ratings_show_unplayed",
          label: "Show unplayed time controls",
          type: "boolean",
          defaultValue: false,
          description: "Time controls you never played, with a dash",
          i18nKey: {
            label: "plugins.chess.sections.ratings.config.ratings_show_unplayed.label",
            description: "plugins.chess.sections.ratings.config.ratings_show_unplayed.description"
          }
        }
        ]
      },
      {
        id: "results",
        name: "Results",
        description: "Wins, draws and losses in bullet, blitz, rapid, classical and daily games",
        i18nKey: {
          name: "plugins.chess.sections.results.name",
          description: "plugins.chess.sections.results.description"
        },
        configOptions: [
        {
          key: "results_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.chess.sections.results.config.results_hide_title.label"
          }
        },
        {
          key: "results_title",
          label: "Title",
          type: "string",
          defaultValue: "Chess Results",
          i18nKey: {
            label: "plugins.chess.sections.results.config.results_title.label",
            defaultValue: "plugins.chess.sections.results.config.results_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "recent_games",
        name: "Recent Games",
        description: "Your latest games: result, opponent, time control and date",
        i18nKey: {
          name: "plugins.chess.sections.recent_games.name",
          description: "plugins.chess.sections.recent_games.description"
        },
        configOptions: [
        {
          key: "recent_games_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.chess.sections.recent_games.config.recent_games_hide_title.label"
          }
        },
        {
          key: "recent_games_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Games",
          i18nKey: {
            label: "plugins.chess.sections.recent_games.config.recent_games_title.label",
            defaultValue: "plugins.chess.sections.recent_games.config.recent_games_title.defaultValue"
          }
        },
        {
          key: "recent_games_max",
          label: "Maximum games",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 10,
          step: 1,
          description: "Maximum 10 games",
          i18nKey: {
            label: "plugins.chess.sections.recent_games.config.recent_games_max.label",
            description: "plugins.chess.sections.recent_games.config.recent_games_max.description"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.chess.displayName",
      description: "plugins.chess.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "lichess.org/@/example",
      "sections": [
        "profile",
        "ratings"
      ]
    },
  },

  codeforces: {
    name: "codeforces",
    displayName: "Codeforces",
    description: "Show your Codeforces competitive programming statistics",
    category: "coding",
    icon: "Code",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "rating_rank",
        name: "Rating & Rank",
        description: "Display your current rating and rank",
        i18nKey: {
          name: "plugins.codeforces.sections.rating_rank.name",
          description: "plugins.codeforces.sections.rating_rank.description"
        },
        configOptions: [
        {
          key: "rating_rank_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.codeforces.sections.rating_rank.config.rating_rank_hide_title.label"
          }
        },
        {
          key: "rating_rank_title",
          label: "Title",
          type: "string",
          defaultValue: "Rating & Rank",
          i18nKey: {
            label: "plugins.codeforces.sections.rating_rank.config.rating_rank_title.label",
            defaultValue: "plugins.codeforces.sections.rating_rank.config.rating_rank_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "contests_participated",
        name: "Contests Participated",
        description: "Display the number of contests you've participated in",
        i18nKey: {
          name: "plugins.codeforces.sections.contests_participated.name",
          description: "plugins.codeforces.sections.contests_participated.description"
        },
        configOptions: [
        {
          key: "contests_participated_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.codeforces.sections.contests_participated.config.contests_participated_hide_title.label"
          }
        },
        {
          key: "contests_participated_title",
          label: "Title",
          type: "string",
          defaultValue: "Contests Participated",
          i18nKey: {
            label: "plugins.codeforces.sections.contests_participated.config.contests_participated_title.label",
            defaultValue: "plugins.codeforces.sections.contests_participated.config.contests_participated_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "problems_solved",
        name: "Problems Solved",
        description: "Display the number of problems solved by difficulty",
        i18nKey: {
          name: "plugins.codeforces.sections.problems_solved.name",
          description: "plugins.codeforces.sections.problems_solved.description"
        },
        configOptions: [
        {
          key: "problems_solved_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.codeforces.sections.problems_solved.config.problems_solved_hide_title.label"
          }
        },
        {
          key: "problems_solved_title",
          label: "Title",
          type: "string",
          defaultValue: "Problems Solved",
          i18nKey: {
            label: "plugins.codeforces.sections.problems_solved.config.problems_solved_title.label",
            defaultValue: "plugins.codeforces.sections.problems_solved.config.problems_solved_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "recent_submissions",
        name: "Recent Submissions",
        description: "Display your recent problem submissions",
        i18nKey: {
          name: "plugins.codeforces.sections.recent_submissions.name",
          description: "plugins.codeforces.sections.recent_submissions.description"
        },
        configOptions: [
        {
          key: "recent_submissions_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.codeforces.sections.recent_submissions.config.recent_submissions_hide_title.label"
          }
        },
        {
          key: "recent_submissions_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Submissions",
          i18nKey: {
            label: "plugins.codeforces.sections.recent_submissions.config.recent_submissions_title.label",
            defaultValue: "plugins.codeforces.sections.recent_submissions.config.recent_submissions_title.defaultValue"
          }
        },
        {
          key: "recent_submissions_max",
          label: "Maximum submissions",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 submissions",
          tooltip: "Maximum number of recent submissions to display. Submissions are ordered by most recent.",
          i18nKey: {
            label: "plugins.codeforces.sections.recent_submissions.config.recent_submissions_max.label",
            description: "plugins.codeforces.sections.recent_submissions.config.recent_submissions_max.description",
            tooltip: "plugins.codeforces.sections.recent_submissions.config.recent_submissions_max.tooltip"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.codeforces.displayName",
      description: "plugins.codeforces.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "example",
      "sections": [
        "rating_rank",
        "contests_participated",
        "problems_solved"
      ]
    },
  },

  codewars: {
    name: "codewars",
    displayName: "Codewars",
    description: "Show your Codewars kata solving statistics",
    category: "coding",
    icon: "Swords",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "rank_honor",
        name: "Rank & Honor",
        description: "Display your current rank and honor points",
        i18nKey: {
          name: "plugins.codewars.sections.rank_honor.name",
          description: "plugins.codewars.sections.rank_honor.description"
        },
        configOptions: [
        {
          key: "rank_honor_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.codewars.sections.rank_honor.config.rank_honor_hide_title.label"
          }
        },
        {
          key: "rank_honor_title",
          label: "Title",
          type: "string",
          defaultValue: "Rank & Honor",
          i18nKey: {
            label: "plugins.codewars.sections.rank_honor.config.rank_honor_title.label",
            defaultValue: "plugins.codewars.sections.rank_honor.config.rank_honor_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "completed_kata",
        name: "Completed Kata",
        description: "Display your recently completed kata",
        i18nKey: {
          name: "plugins.codewars.sections.completed_kata.name",
          description: "plugins.codewars.sections.completed_kata.description"
        },
        configOptions: [
        {
          key: "completed_kata_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.codewars.sections.completed_kata.config.completed_kata_hide_title.label"
          }
        },
        {
          key: "completed_kata_title",
          label: "Title",
          type: "string",
          defaultValue: "Completed Kata",
          i18nKey: {
            label: "plugins.codewars.sections.completed_kata.config.completed_kata_title.label",
            defaultValue: "plugins.codewars.sections.completed_kata.config.completed_kata_title.defaultValue"
          }
        },
        {
          key: "completed_kata_max",
          label: "Maximum kata",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 kata",
          tooltip: "Maximum number of completed kata to display. Kata are ordered by most recently completed.",
          i18nKey: {
            label: "plugins.codewars.sections.completed_kata.config.completed_kata_max.label",
            description: "plugins.codewars.sections.completed_kata.config.completed_kata_max.description",
            tooltip: "plugins.codewars.sections.completed_kata.config.completed_kata_max.tooltip"
          }
        }
        ]
      },
      {
        id: "languages_proficiency",
        name: "Languages Proficiency",
        description: "Display your proficiency in different programming languages",
        i18nKey: {
          name: "plugins.codewars.sections.languages_proficiency.name",
          description: "plugins.codewars.sections.languages_proficiency.description"
        },
        configOptions: [
        {
          key: "languages_proficiency_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.codewars.sections.languages_proficiency.config.languages_proficiency_hide_title.label"
          }
        },
        {
          key: "languages_proficiency_title",
          label: "Title",
          type: "string",
          defaultValue: "Languages Proficiency",
          i18nKey: {
            label: "plugins.codewars.sections.languages_proficiency.config.languages_proficiency_title.label",
            defaultValue: "plugins.codewars.sections.languages_proficiency.config.languages_proficiency_title.defaultValue"
          }
        },
        {
          key: "languages_proficiency_max",
          label: "Maximum languages",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 languages",
          tooltip: "Maximum number of languages to display. Languages are ordered by score (highest score first).",
          i18nKey: {
            label: "plugins.codewars.sections.languages_proficiency.config.languages_proficiency_max.label",
            description: "plugins.codewars.sections.languages_proficiency.config.languages_proficiency_max.description",
            tooltip: "plugins.codewars.sections.languages_proficiency.config.languages_proficiency_max.tooltip"
          }
        }
        ]
      },
      {
        id: "leaderboard_position",
        name: "Leaderboard Position",
        description: "Display your position on the global leaderboard",
        i18nKey: {
          name: "plugins.codewars.sections.leaderboard_position.name",
          description: "plugins.codewars.sections.leaderboard_position.description"
        },
        configOptions: [
        {
          key: "leaderboard_position_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.codewars.sections.leaderboard_position.config.leaderboard_position_hide_title.label"
          }
        },
        {
          key: "leaderboard_position_title",
          label: "Title",
          type: "string",
          defaultValue: "Leaderboard Position",
          i18nKey: {
            label: "plugins.codewars.sections.leaderboard_position.config.leaderboard_position_title.label",
            defaultValue: "plugins.codewars.sections.leaderboard_position.config.leaderboard_position_title.defaultValue"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.codewars.displayName",
      description: "plugins.codewars.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "example",
      "sections": [
        "rank_honor",
        "completed_kata",
        "languages_proficiency"
      ]
    },
  },

  devto: {
    name: "devto",
    displayName: "Dev.to",
    description: "Show your Dev.to profile and recent articles",
    category: "coding",
    icon: "PenLine",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "profile",
        name: "Profile",
        description: "Name, avatar, location and join date",
        i18nKey: {
          name: "plugins.devto.sections.profile.name",
          description: "plugins.devto.sections.profile.description"
        },
        configOptions: [
        {
          key: "profile_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.devto.sections.profile.config.profile_hide_title.label"
          }
        },
        {
          key: "profile_title",
          label: "Title",
          type: "string",
          defaultValue: "Dev.to",
          i18nKey: {
            label: "plugins.devto.sections.profile.config.profile_title.label",
            defaultValue: "plugins.devto.sections.profile.config.profile_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "recent_articles",
        name: "Recent Articles",
        description: "Latest posts with reactions and comments",
        i18nKey: {
          name: "plugins.devto.sections.recent_articles.name",
          description: "plugins.devto.sections.recent_articles.description"
        },
        configOptions: [
        {
          key: "recent_articles_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.devto.sections.recent_articles.config.recent_articles_hide_title.label"
          }
        },
        {
          key: "recent_articles_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Articles",
          i18nKey: {
            label: "plugins.devto.sections.recent_articles.config.recent_articles_title.label",
            defaultValue: "plugins.devto.sections.recent_articles.config.recent_articles_title.defaultValue"
          }
        },
        {
          key: "recent_articles_max",
          label: "Max items",
          type: "number",
          defaultValue: 5,
          i18nKey: {
            label: "plugins.devto.sections.recent_articles.config.recent_articles_max.label"
          }
        }
        ]
      },
      {
        id: "top_tags",
        name: "Top Tags",
        description: "Most used tags across your recent posts. Counts that window, not your whole history.",
        i18nKey: {
          name: "plugins.devto.sections.top_tags.name",
          description: "plugins.devto.sections.top_tags.description"
        },
        configOptions: [
        {
          key: "top_tags_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.devto.sections.top_tags.config.top_tags_hide_title.label"
          }
        },
        {
          key: "top_tags_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Tags (recent posts)",
          i18nKey: {
            label: "plugins.devto.sections.top_tags.config.top_tags_title.label",
            defaultValue: "plugins.devto.sections.top_tags.config.top_tags_title.defaultValue"
          }
        },
        {
          key: "top_tags_max",
          label: "Max tags",
          type: "number",
          defaultValue: 8,
          i18nKey: {
            label: "plugins.devto.sections.top_tags.config.top_tags_max.label"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.devto.displayName",
      description: "plugins.devto.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "weebprofile",
      "sections": [
        "profile",
        "recent_articles"
      ]
    },
  },

  duolingo: {
    name: "duolingo",
    displayName: "Duolingo",
    description: "Show your Duolingo learning statistics",
    category: "languages",
    icon: "BookOpen",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "current_streak",
        name: "Duolingo Streak",
        description: "Display your current streak in days",
        i18nKey: {
          name: "plugins.duolingo.sections.current_streak.name",
          description: "plugins.duolingo.sections.current_streak.description"
        },
        configOptions: [
        {
          key: "current_streak_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.duolingo.sections.current_streak.config.current_streak_hide_title.label"
          }
        },
        {
          key: "current_streak_title",
          label: "Title",
          type: "string",
          defaultValue: "Current Streak",
          i18nKey: {
            label: "plugins.duolingo.sections.current_streak.config.current_streak_title.label",
            defaultValue: "plugins.duolingo.sections.current_streak.config.current_streak_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "total_xp",
        name: "Total XP",
        description: "Display your total XP accumulated",
        i18nKey: {
          name: "plugins.duolingo.sections.total_xp.name",
          description: "plugins.duolingo.sections.total_xp.description"
        },
        configOptions: [
        {
          key: "total_xp_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.duolingo.sections.total_xp.config.total_xp_hide_title.label"
          }
        },
        {
          key: "total_xp_title",
          label: "Title",
          type: "string",
          defaultValue: "Total XP",
          i18nKey: {
            label: "plugins.duolingo.sections.total_xp.config.total_xp_title.label",
            defaultValue: "plugins.duolingo.sections.total_xp.config.total_xp_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "languages_learning",
        name: "Languages Learning",
        description: "Display languages you're learning with XP per language",
        i18nKey: {
          name: "plugins.duolingo.sections.languages_learning.name",
          description: "plugins.duolingo.sections.languages_learning.description"
        },
        configOptions: [
        {
          key: "languages_learning_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.duolingo.sections.languages_learning.config.languages_learning_hide_title.label"
          }
        },
        {
          key: "languages_learning_title",
          label: "Title",
          type: "string",
          defaultValue: "Languages Learning",
          i18nKey: {
            label: "plugins.duolingo.sections.languages_learning.config.languages_learning_title.label",
            defaultValue: "plugins.duolingo.sections.languages_learning.config.languages_learning_title.defaultValue"
          }
        },
        {
          key: "languages_learning_max",
          label: "Maximum languages",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 languages",
          tooltip: "Maximum number of languages that will be displayed. Languages are ordered by total XP (highest XP first).",
          i18nKey: {
            label: "plugins.duolingo.sections.languages_learning.config.languages_learning_max.label",
            description: "plugins.duolingo.sections.languages_learning.config.languages_learning_max.description",
            tooltip: "plugins.duolingo.sections.languages_learning.config.languages_learning_max.tooltip"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.duolingo.displayName",
      description: "plugins.duolingo.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "example",
      "sections": [
        "current_streak",
        "total_xp",
        "languages_learning"
      ]
    },
  },

  github: {
    name: "github",
    displayName: "GitHub",
    description: "Show your GitHub statistics",
    category: "coding",
    icon: "Github",
    requiredFields: ["username"],
    essentialConfigKeys: ["pat"],
    essentialConfigKeysMetadata: [
        {
          key: "pat",
          label: "GitHub Classic Token",
          type: "password",
          placeholder: "ghp_...",
          description: "A classic token with no scopes is enough: the card only reads public data.",
          helpUrl: "https://github.com/settings/tokens/new?description=WeebProfile%20GitHub%20Plugin&default_expires_at=none",
          docKey: "github.pat",
          i18nKey: {
            label: "plugins.github.essentialConfig.pat.label",
            placeholder: "plugins.github.essentialConfig.pat.placeholder",
            description: "plugins.github.essentialConfig.pat.description"
          }
        }
    ],
    sections: [
      {
        id: "profile",
        name: "Profile",
        description: "User profile with avatar and basic statistics",
        i18nKey: {
          name: "plugins.github.sections.profile.name",
          description: "plugins.github.sections.profile.description"
        },
        configOptions: []
      },
      {
        id: "activity",
        name: "Activity",
        description: "Activity statistics (commits, PRs, issues)",
        i18nKey: {
          name: "plugins.github.sections.activity.name",
          description: "plugins.github.sections.activity.description"
        },
        configOptions: [
        {
          key: "activity_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.activity.config.activity_hide_title.label"
          }
        },
        {
          key: "activity_title",
          label: "Title",
          type: "string",
          defaultValue: "Activity",
          i18nKey: {
            label: "plugins.github.sections.activity.config.activity_title.label",
            defaultValue: "plugins.github.sections.activity.config.activity_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "followup",
        name: "Issues & Pull Requests",
        description: "Issues and pull requests by state: open, closed, merged and drafts",
        i18nKey: {
          name: "plugins.github.sections.followup.name",
          description: "plugins.github.sections.followup.description"
        },
        configOptions: [
        {
          key: "followup_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.followup.config.followup_hide_title.label"
          }
        },
        {
          key: "followup_title",
          label: "Title",
          type: "string",
          defaultValue: "Issues & Pull Requests",
          i18nKey: {
            label: "plugins.github.sections.followup.config.followup_title.label",
            defaultValue: "plugins.github.sections.followup.config.followup_title.defaultValue"
          }
        },
        {
          key: "followup_scope",
          label: "Count",
          type: "select",
          defaultValue: "created",
          tooltip: "'Opened by me' counts the issues and pull requests you opened on any repository. 'On my repositories' counts the ones anyone opened on repositories you own.",
          options: [
            { value: "created", label: "Opened by me" },
            { value: "repositories", label: "On my repositories" }
          ],
          i18nKey: {
            label: "plugins.github.sections.followup.config.followup_scope.label",
            tooltip: "plugins.github.sections.followup.config.followup_scope.tooltip",
            options: {
              "created": "plugins.github.sections.followup.config.followup_scope.options.created",
              "repositories": "plugins.github.sections.followup.config.followup_scope.options.repositories"
            }
          }
        },
        {
          key: "followup_include_archived",
          label: "Include archived repositories",
          type: "boolean",
          defaultValue: true,
          tooltip: "Turn off to leave out issues and pull requests of archived repositories.",
          i18nKey: {
            label: "plugins.github.sections.followup.config.followup_include_archived.label",
            tooltip: "plugins.github.sections.followup.config.followup_include_archived.tooltip"
          }
        }
        ]
      },
      {
        id: "repositories",
        name: "Repositories",
        description: "List of repositories",
        i18nKey: {
          name: "plugins.github.sections.repositories.name",
          description: "plugins.github.sections.repositories.description"
        },
        configOptions: [
        {
          key: "repositories_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.repositories.config.repositories_hide_title.label"
          }
        },
        {
          key: "repositories_title",
          label: "Title",
          type: "string",
          defaultValue: "Repositories",
          i18nKey: {
            label: "plugins.github.sections.repositories.config.repositories_title.label",
            defaultValue: "plugins.github.sections.repositories.config.repositories_title.defaultValue"
          }
        },
        {
          key: "repositories_use_private",
          label: "Include private repositories",
          type: "boolean",
          defaultValue: false,
          tooltip: "Shows private repositories, names included, in every GitHub section of this public card. Needs a token with the 'repo' scope; the token from the setup link has none, so with it this does nothing.",
          i18nKey: {
            label: "plugins.github.sections.repositories.config.repositories_use_private.label",
            tooltip: "plugins.github.sections.repositories.config.repositories_use_private.tooltip"
          }
        }
        ]
      },
      {
        id: "favorite_languages",
        name: "Favorite Languages",
        description: "Most used programming languages",
        i18nKey: {
          name: "plugins.github.sections.favorite_languages.name",
          description: "plugins.github.sections.favorite_languages.description"
        },
        configOptions: [
        {
          key: "favorite_languages_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.favorite_languages.config.favorite_languages_hide_title.label"
          }
        },
        {
          key: "favorite_languages_title",
          label: "Title",
          type: "string",
          defaultValue: "Favorite Languages",
          i18nKey: {
            label: "plugins.github.sections.favorite_languages.config.favorite_languages_title.label",
            defaultValue: "plugins.github.sections.favorite_languages.config.favorite_languages_title.defaultValue"
          }
        },
        {
          key: "favorite_languages_max_languages",
          label: "Maximum languages",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 languages",
          tooltip: "Maximum number of programming languages to display. Languages are ordered by total bytes of code (most used first).",
          i18nKey: {
            label: "plugins.github.sections.favorite_languages.config.favorite_languages_max_languages.label",
            description: "plugins.github.sections.favorite_languages.config.favorite_languages_max_languages.description",
            tooltip: "plugins.github.sections.favorite_languages.config.favorite_languages_max_languages.tooltip"
          }
        },
        {
          key: "favorite_languages_ignore_languages",
          label: "Ignore languages",
          type: "string",
          defaultValue: "",
          description: "Comma-separated list of languages to ignore",
          i18nKey: {
            label: "plugins.github.sections.favorite_languages.config.favorite_languages_ignore_languages.label",
            description: "plugins.github.sections.favorite_languages.config.favorite_languages_ignore_languages.description"
          }
        }
        ]
      },
      {
        id: "favorite_license",
        name: "Favorite License",
        description: "Most used license in repositories",
        i18nKey: {
          name: "plugins.github.sections.favorite_license.name",
          description: "plugins.github.sections.favorite_license.description"
        },
        configOptions: [
        {
          key: "favorite_license_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.favorite_license.config.favorite_license_hide_title.label"
          }
        },
        {
          key: "favorite_license_title",
          label: "Title",
          type: "string",
          defaultValue: "Favorite License",
          i18nKey: {
            label: "plugins.github.sections.favorite_license.config.favorite_license_title.label",
            defaultValue: "plugins.github.sections.favorite_license.config.favorite_license_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "calendar",
        name: "Calendar",
        description: "Contribution calendar",
        i18nKey: {
          name: "plugins.github.sections.calendar.name",
          description: "plugins.github.sections.calendar.description"
        },
        configOptions: [
        {
          key: "calendar_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.calendar.config.calendar_hide_title.label"
          }
        },
        {
          key: "calendar_title",
          label: "Title",
          type: "string",
          defaultValue: "Calendar",
          i18nKey: {
            label: "plugins.github.sections.calendar.config.calendar_title.label",
            defaultValue: "plugins.github.sections.calendar.config.calendar_title.defaultValue"
          }
        },
        {
          key: "calendar_year_mode",
          label: "Year Mode",
          type: "select",
          defaultValue: "current_year",
          description: "Which year(s) to display in the contribution calendar",
          tooltip: "Select which year(s) to display: Last Year (previous year), Current Year (this year), or Full (multiple years up to max).",
          options: [
            { value: "last_year", label: "Last Year" },
            { value: "current_year", label: "Current Year" },
            { value: "last_6_months", label: "Last 6 Months" },
            { value: "full", label: "Full (Multiple Years)" }
          ],
          i18nKey: {
            label: "plugins.github.sections.calendar.config.calendar_year_mode.label",
            description: "plugins.github.sections.calendar.config.calendar_year_mode.description",
            tooltip: "plugins.github.sections.calendar.config.calendar_year_mode.tooltip",
            options: {
              "last_year": "plugins.github.sections.calendar.config.calendar_year_mode.options.last_year",
              "current_year": "plugins.github.sections.calendar.config.calendar_year_mode.options.current_year",
              "last_6_months": "plugins.github.sections.calendar.config.calendar_year_mode.options.last_6_months",
              "full": "plugins.github.sections.calendar.config.calendar_year_mode.options.full"
            }
          }
        },
        {
          key: "calendar_full_max_years",
          label: "Max Years (Full Mode)",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 10,
          description: "Maximum number of years to fetch when using 'full' mode",
          tooltip: "When calendar_year_mode is 'full', this sets the maximum number of years to fetch (starting from current year going back).",
          i18nKey: {
            label: "plugins.github.sections.calendar.config.calendar_full_max_years.label",
            description: "plugins.github.sections.calendar.config.calendar_full_max_years.description",
            tooltip: "plugins.github.sections.calendar.config.calendar_full_max_years.tooltip"
          }
        },
        {
          key: "calendar_hide_legends",
          label: "Hide Contribution Legend",
          type: "boolean",
          defaultValue: false,
          description: "Hide the contribution level legend (Less, No contributions, etc.)",
          i18nKey: {
            label: "plugins.github.sections.calendar.config.calendar_hide_legends.label",
            description: "plugins.github.sections.calendar.config.calendar_hide_legends.description"
          }
        },
        {
          key: "calendar_hide_weeks",
          label: "Hide Weekday Labels",
          type: "boolean",
          defaultValue: false,
          description: "Hide weekday labels (Sun, Mon, Tue, etc.) on the left side",
          i18nKey: {
            label: "plugins.github.sections.calendar.config.calendar_hide_weeks.label",
            description: "plugins.github.sections.calendar.config.calendar_hide_weeks.description"
          }
        },
        {
          key: "calendar_hide_months",
          label: "Hide Month Labels",
          type: "boolean",
          defaultValue: false,
          description: "Hide month labels (Jan, Feb, Mar, etc.) on the top",
          i18nKey: {
            label: "plugins.github.sections.calendar.config.calendar_hide_months.label",
            description: "plugins.github.sections.calendar.config.calendar_hide_months.description"
          }
        }
        ]
      },
      {
        id: "isocalendar",
        name: "Isometric Calendar",
        description: "Contribution calendar in 3D, with streaks, best day and average per day",
        i18nKey: {
          name: "plugins.github.sections.isocalendar.name",
          description: "plugins.github.sections.isocalendar.description"
        },
        configOptions: [
        {
          key: "isocalendar_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.isocalendar.config.isocalendar_hide_title.label"
          }
        },
        {
          key: "isocalendar_title",
          label: "Title",
          type: "string",
          defaultValue: "Isometric Calendar",
          i18nKey: {
            label: "plugins.github.sections.isocalendar.config.isocalendar_title.label",
            defaultValue: "plugins.github.sections.isocalendar.config.isocalendar_title.defaultValue"
          }
        },
        {
          key: "isocalendar_duration",
          label: "Duration",
          type: "select",
          defaultValue: "half_year",
          description: "How far back the calendar goes, ending today",
          tooltip: "Half a year draws the last 26 weeks, a full year the last 53.",
          options: [
            { value: "half_year", label: "Half a year" },
            { value: "full_year", label: "Full year" }
          ],
          i18nKey: {
            label: "plugins.github.sections.isocalendar.config.isocalendar_duration.label",
            description: "plugins.github.sections.isocalendar.config.isocalendar_duration.description",
            tooltip: "plugins.github.sections.isocalendar.config.isocalendar_duration.tooltip",
            options: {
              "half_year": "plugins.github.sections.isocalendar.config.isocalendar_duration.options.half_year",
              "full_year": "plugins.github.sections.isocalendar.config.isocalendar_duration.options.full_year"
            }
          }
        },
        {
          key: "isocalendar_hide_stats",
          label: "Hide statistics",
          type: "boolean",
          defaultValue: false,
          description: "Hide the current and best streaks, the best day and the average per day",
          i18nKey: {
            label: "plugins.github.sections.isocalendar.config.isocalendar_hide_stats.label",
            description: "plugins.github.sections.isocalendar.config.isocalendar_hide_stats.description"
          }
        }
        ]
      },
      {
        id: "code_habits",
        name: "Code Habits",
        description: "Code habits (hours, days of the week)",
        i18nKey: {
          name: "plugins.github.sections.code_habits.name",
          description: "plugins.github.sections.code_habits.description"
        },
        configOptions: [
        {
          key: "code_habits_variant",
          label: "Layout",
          type: "select",
          defaultValue: "bars",
          description: "How the commits are drawn",
          tooltip: "Bars: commits per hour and per weekday. Punch card: a dot per weekday and hour, bigger where you commit most. Summary: peak hour, busiest day and rhythm over an hour-by-hour strip. The punch card and the summary leave the hour, weekday and language charts out.",
          options: [
            { value: "bars", label: "Bars (hours and weekdays)" },
            { value: "punchcard", label: "Punch card (weekday × hour)" },
            { value: "summary", label: "Summary (highlights and an hour strip)" }
          ],
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_variant.label",
            description: "plugins.github.sections.code_habits.config.code_habits_variant.description",
            tooltip: "plugins.github.sections.code_habits.config.code_habits_variant.tooltip",
            options: {
              "bars": "plugins.github.sections.code_habits.config.code_habits_variant.options.bars",
              "punchcard": "plugins.github.sections.code_habits.config.code_habits_variant.options.punchcard",
              "summary": "plugins.github.sections.code_habits.config.code_habits_variant.options.summary"
            }
          }
        },
        {
          key: "code_habits_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_hide_title.label"
          }
        },
        {
          key: "code_habits_title",
          label: "Title",
          type: "string",
          defaultValue: "Code Habits",
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_title.label",
            defaultValue: "plugins.github.sections.code_habits.config.code_habits_title.defaultValue"
          }
        },
        {
          key: "code_habits_hide_languages",
          label: "Hide languages",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_hide_languages.label"
          }
        },
        {
          key: "code_habits_hide_stats",
          label: "Hide statistics",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_hide_stats.label"
          }
        },
        {
          key: "code_habits_hide_weekdays",
          label: "Hide weekdays",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_hide_weekdays.label"
          }
        },
        {
          key: "code_habits_hide_hours",
          label: "Hide hours",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_hide_hours.label"
          }
        },
        {
          key: "code_habits_hide_footer",
          label: "Hide footer",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_hide_footer.label"
          }
        },
        {
          key: "code_habits_timezone",
          label: "Time zone",
          type: "string",
          defaultValue: "UTC",
          description: "IANA time zone for the hours and weekdays, e.g. America/Sao_Paulo",
          tooltip: "Commits are counted at the hour and day they were pushed, on this clock. The card shows its offset next to the hours. An unknown zone falls back to UTC.",
          i18nKey: {
            label: "plugins.github.sections.code_habits.config.code_habits_timezone.label",
            description: "plugins.github.sections.code_habits.config.code_habits_timezone.description",
            tooltip: "plugins.github.sections.code_habits.config.code_habits_timezone.tooltip",
            defaultValue: "plugins.github.sections.code_habits.config.code_habits_timezone.defaultValue"
          }
        }
        ]
      },
      {
        id: "lines",
        name: "Lines of Code",
        description: "Lines added and deleted in your repositories, per week and per repository",
        i18nKey: {
          name: "plugins.github.sections.lines.name",
          description: "plugins.github.sections.lines.description"
        },
        configOptions: [
        {
          key: "lines_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.lines.config.lines_hide_title.label"
          }
        },
        {
          key: "lines_title",
          label: "Title",
          type: "string",
          defaultValue: "Lines of Code",
          i18nKey: {
            label: "plugins.github.sections.lines.config.lines_title.label",
            defaultValue: "plugins.github.sections.lines.config.lines_title.defaultValue"
          }
        },
        {
          key: "lines_hide_history",
          label: "Hide weekly chart",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.lines.config.lines_hide_history.label"
          }
        },
        {
          key: "lines_chart_type",
          label: "Chart type",
          type: "select",
          defaultValue: "area",
          tooltip: "Additions are drawn above the line, deletions below it.",
          options: [
            { value: "area", label: "Area" },
            { value: "bars", label: "Bars" }
          ],
          i18nKey: {
            label: "plugins.github.sections.lines.config.lines_chart_type.label",
            tooltip: "plugins.github.sections.lines.config.lines_chart_type.tooltip",
            options: {
              "area": "plugins.github.sections.lines.config.lines_chart_type.options.area",
              "bars": "plugins.github.sections.lines.config.lines_chart_type.options.bars"
            }
          }
        },
        {
          key: "lines_history_period",
          label: "Chart period",
          type: "select",
          defaultValue: "1_year",
          options: [
            { value: "6_months", label: "Last 6 months" },
            { value: "1_year", label: "Last 12 months" },
            { value: "2_years", label: "Last 2 years" }
          ],
          i18nKey: {
            label: "plugins.github.sections.lines.config.lines_history_period.label",
            options: {
              "6_months": "plugins.github.sections.lines.config.lines_history_period.options.6_months",
              "1_year": "plugins.github.sections.lines.config.lines_history_period.options.1_year",
              "2_years": "plugins.github.sections.lines.config.lines_history_period.options.2_years"
            }
          }
        },
        {
          key: "lines_repositories_shown",
          label: "Repositories listed",
          type: "number",
          defaultValue: 4,
          min: 0,
          max: 10,
          step: 1,
          description: "0 hides the list",
          tooltip: "The repositories where you changed the most lines, all time.",
          i18nKey: {
            label: "plugins.github.sections.lines.config.lines_repositories_shown.label",
            description: "plugins.github.sections.lines.config.lines_repositories_shown.description",
            tooltip: "plugins.github.sections.lines.config.lines_repositories_shown.tooltip"
          }
        },
        {
          key: "lines_repositories_max",
          label: "Repositories counted",
          type: "number",
          defaultValue: 20,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 repositories",
          tooltip: "Your own repositories (not forks) pushed to most recently. GitHub computes each one's statistics on the first request and does not count lines in repositories with 10,000 commits or more.",
          i18nKey: {
            label: "plugins.github.sections.lines.config.lines_repositories_max.label",
            description: "plugins.github.sections.lines.config.lines_repositories_max.description",
            tooltip: "plugins.github.sections.lines.config.lines_repositories_max.tooltip"
          }
        }
        ]
      },
      {
        id: "starred_repositories",
        name: "Starred Repositories",
        description: "Starred repositories",
        i18nKey: {
          name: "plugins.github.sections.starred_repositories.name",
          description: "plugins.github.sections.starred_repositories.description"
        },
        configOptions: [
        {
          key: "starred_repositories_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.starred_repositories.config.starred_repositories_hide_title.label"
          }
        },
        {
          key: "starred_repositories_title",
          label: "Title",
          type: "string",
          defaultValue: "Starred Repositories",
          i18nKey: {
            label: "plugins.github.sections.starred_repositories.config.starred_repositories_title.label",
            defaultValue: "plugins.github.sections.starred_repositories.config.starred_repositories_title.defaultValue"
          }
        },
        {
          key: "starred_repositories_max",
          label: "Maximum repositories",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 repositories",
          tooltip: "Maximum number of starred repositories to display. Repositories are ordered by most recently starred.",
          i18nKey: {
            label: "plugins.github.sections.starred_repositories.config.starred_repositories_max.label",
            description: "plugins.github.sections.starred_repositories.config.starred_repositories_max.description",
            tooltip: "plugins.github.sections.starred_repositories.config.starred_repositories_max.tooltip"
          }
        }
        ]
      },
      {
        id: "gists",
        name: "Gists",
        description: "User's public gists",
        i18nKey: {
          name: "plugins.github.sections.gists.name",
          description: "plugins.github.sections.gists.description"
        },
        configOptions: [
        {
          key: "gists_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.gists.config.gists_hide_title.label"
          }
        },
        {
          key: "gists_title",
          label: "Title",
          type: "string",
          defaultValue: "Gists",
          i18nKey: {
            label: "plugins.github.sections.gists.config.gists_title.label",
            defaultValue: "plugins.github.sections.gists.config.gists_title.defaultValue"
          }
        },
        {
          key: "gists_max",
          label: "Maximum gists",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 gists",
          tooltip: "Maximum number of gists to display. Gists are ordered by most recently created.",
          i18nKey: {
            label: "plugins.github.sections.gists.config.gists_max.label",
            description: "plugins.github.sections.gists.config.gists_max.description",
            tooltip: "plugins.github.sections.gists.config.gists_max.tooltip"
          }
        }
        ]
      },
      {
        id: "stargazers",
        name: "Stargazers",
        description: "Total stars received on repositories",
        i18nKey: {
          name: "plugins.github.sections.stargazers.name",
          description: "plugins.github.sections.stargazers.description"
        },
        configOptions: [
        {
          key: "stargazers_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.stargazers.config.stargazers_hide_title.label"
          }
        },
        {
          key: "stargazers_title",
          label: "Title",
          type: "string",
          defaultValue: "Stargazers",
          i18nKey: {
            label: "plugins.github.sections.stargazers.config.stargazers_title.label",
            defaultValue: "plugins.github.sections.stargazers.config.stargazers_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "top_repositories",
        name: "Top Repositories",
        description: "Repositories with most stars",
        i18nKey: {
          name: "plugins.github.sections.top_repositories.name",
          description: "plugins.github.sections.top_repositories.description"
        },
        configOptions: [
        {
          key: "top_repositories_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.top_repositories.config.top_repositories_hide_title.label"
          }
        },
        {
          key: "top_repositories_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Repositories",
          i18nKey: {
            label: "plugins.github.sections.top_repositories.config.top_repositories_title.label",
            defaultValue: "plugins.github.sections.top_repositories.config.top_repositories_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "star_lists",
        name: "Star Lists",
        description: "Organized lists of starred repositories",
        i18nKey: {
          name: "plugins.github.sections.star_lists.name",
          description: "plugins.github.sections.star_lists.description"
        },
        configOptions: [
        {
          key: "star_lists_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.star_lists.config.star_lists_hide_title.label"
          }
        },
        {
          key: "star_lists_title",
          label: "Title",
          type: "string",
          defaultValue: "Star Lists",
          i18nKey: {
            label: "plugins.github.sections.star_lists.config.star_lists_title.label",
            defaultValue: "plugins.github.sections.star_lists.config.star_lists_title.defaultValue"
          }
        },
        {
          key: "star_lists_max",
          label: "Maximum lists",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 lists",
          tooltip: "Maximum number of star lists to display, in GitHub's order: the list a repository was last added to first. Private lists are never shown.",
          i18nKey: {
            label: "plugins.github.sections.star_lists.config.star_lists_max.label",
            description: "plugins.github.sections.star_lists.config.star_lists_max.description",
            tooltip: "plugins.github.sections.star_lists.config.star_lists_max.tooltip"
          }
        }
        ]
      },
      {
        id: "notable_contributions",
        name: "Notable Contributions",
        description: "Notable contributions to repositories",
        i18nKey: {
          name: "plugins.github.sections.notable_contributions.name",
          description: "plugins.github.sections.notable_contributions.description"
        },
        configOptions: [
        {
          key: "notable_contributions_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.notable_contributions.config.notable_contributions_hide_title.label"
          }
        },
        {
          key: "notable_contributions_title",
          label: "Title",
          type: "string",
          defaultValue: "Notable Contributions",
          i18nKey: {
            label: "plugins.github.sections.notable_contributions.config.notable_contributions_title.label",
            defaultValue: "plugins.github.sections.notable_contributions.config.notable_contributions_title.defaultValue"
          }
        },
        {
          key: "notable_contributions_max",
          label: "Maximum contributions",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 contributions",
          tooltip: "Maximum number of notable contributions to display. Contributions are ordered by most recent.",
          i18nKey: {
            label: "plugins.github.sections.notable_contributions.config.notable_contributions_max.label",
            description: "plugins.github.sections.notable_contributions.config.notable_contributions_max.description",
            tooltip: "plugins.github.sections.notable_contributions.config.notable_contributions_max.tooltip"
          }
        }
        ]
      },
      {
        id: "recent_activity",
        name: "Recent Activity",
        description: "User's recent activity",
        i18nKey: {
          name: "plugins.github.sections.recent_activity.name",
          description: "plugins.github.sections.recent_activity.description"
        },
        configOptions: [
        {
          key: "recent_activity_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.recent_activity.config.recent_activity_hide_title.label"
          }
        },
        {
          key: "recent_activity_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Activity",
          i18nKey: {
            label: "plugins.github.sections.recent_activity.config.recent_activity_title.label",
            defaultValue: "plugins.github.sections.recent_activity.config.recent_activity_title.defaultValue"
          }
        },
        {
          key: "recent_activity_max",
          label: "Maximum activities",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 activities",
          tooltip: "Maximum number of recent activities to display. Activities are ordered by most recent.",
          i18nKey: {
            label: "plugins.github.sections.recent_activity.config.recent_activity_max.label",
            description: "plugins.github.sections.recent_activity.config.recent_activity_max.description",
            tooltip: "plugins.github.sections.recent_activity.config.recent_activity_max.tooltip"
          }
        }
        ]
      },
      {
        id: "introduction",
        name: "Introduction",
        description: "User profile introduction",
        i18nKey: {
          name: "plugins.github.sections.introduction.name",
          description: "plugins.github.sections.introduction.description"
        },
        configOptions: [
        {
          key: "introduction_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.introduction.config.introduction_hide_title.label"
          }
        },
        {
          key: "introduction_title",
          label: "Title",
          type: "string",
          defaultValue: "Introduction",
          i18nKey: {
            label: "plugins.github.sections.introduction.config.introduction_title.label",
            defaultValue: "plugins.github.sections.introduction.config.introduction_title.defaultValue"
          }
        },
        {
          key: "introduction_custom_text",
          label: "Custom text",
          type: "string",
          defaultValue: "",
          description: "Custom text to display before the bio",
          tooltip: "Optional custom text that will be displayed before the user's bio. Leave empty to only show the bio.",
          i18nKey: {
            label: "plugins.github.sections.introduction.config.introduction_custom_text.label",
            description: "plugins.github.sections.introduction.config.introduction_custom_text.description",
            tooltip: "plugins.github.sections.introduction.config.introduction_custom_text.tooltip"
          }
        }
        ]
      },
      {
        id: "featured_repositories",
        name: "Featured Repositories",
        description: "Featured repositories (requires repository URL)",
        i18nKey: {
          name: "plugins.github.sections.featured_repositories.name",
          description: "plugins.github.sections.featured_repositories.description"
        },
        configOptions: [
        {
          key: "featured_repositories_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.featured_repositories.config.featured_repositories_hide_title.label"
          }
        },
        {
          key: "featured_repositories_title",
          label: "Title",
          type: "string",
          defaultValue: "Featured Repositories",
          i18nKey: {
            label: "plugins.github.sections.featured_repositories.config.featured_repositories_title.label",
            defaultValue: "plugins.github.sections.featured_repositories.config.featured_repositories_title.defaultValue"
          }
        },
        {
          key: "featured_repositories_urls",
          label: "Repository URLs",
          type: "string",
          defaultValue: "",
          description: "Comma-separated repository URLs (e.g., 'owner/repo1,owner/repo2'). Maximum 20 repositories.",
          tooltip: "Enter repository URLs in the format 'owner/repo'. Separate multiple repositories with commas. Maximum 20 repositories can be featured.",
          i18nKey: {
            label: "plugins.github.sections.featured_repositories.config.featured_repositories_urls.label",
            description: "plugins.github.sections.featured_repositories.config.featured_repositories_urls.description",
            tooltip: "plugins.github.sections.featured_repositories.config.featured_repositories_urls.tooltip"
          }
        }
        ]
      },
      {
        id: "sponsorships",
        name: "GitHub Sponsorships",
        description: "Sponsorships do GitHub",
        i18nKey: {
          name: "plugins.github.sections.sponsorships.name",
          description: "plugins.github.sections.sponsorships.description"
        },
        configOptions: [
        {
          key: "sponsorships_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.sponsorships.config.sponsorships_hide_title.label"
          }
        },
        {
          key: "sponsorships_title",
          label: "Title",
          type: "string",
          defaultValue: "Sponsorships",
          i18nKey: {
            label: "plugins.github.sections.sponsorships.config.sponsorships_title.label",
            defaultValue: "plugins.github.sections.sponsorships.config.sponsorships_title.defaultValue"
          }
        },
        {
          key: "sponsorships_max",
          label: "Maximum sponsorships",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 sponsorships",
          tooltip: "Maximum number of sponsorships to display. Sponsorships are ordered by most recent.",
          i18nKey: {
            label: "plugins.github.sections.sponsorships.config.sponsorships_max.label",
            description: "plugins.github.sections.sponsorships.config.sponsorships_max.description",
            tooltip: "plugins.github.sections.sponsorships.config.sponsorships_max.tooltip"
          }
        }
        ]
      },
      {
        id: "sponsors",
        name: "GitHub Sponsors",
        description: "Sponsors do GitHub",
        i18nKey: {
          name: "plugins.github.sections.sponsors.name",
          description: "plugins.github.sections.sponsors.description"
        },
        configOptions: [
        {
          key: "sponsors_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.sponsors.config.sponsors_hide_title.label"
          }
        },
        {
          key: "sponsors_title",
          label: "Title",
          type: "string",
          defaultValue: "Sponsors",
          i18nKey: {
            label: "plugins.github.sections.sponsors.config.sponsors_title.label",
            defaultValue: "plugins.github.sections.sponsors.config.sponsors_title.defaultValue"
          }
        },
        {
          key: "sponsors_max",
          label: "Maximum sponsors",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 sponsors",
          tooltip: "Maximum number of sponsors to display. Sponsors are ordered by most recent.",
          i18nKey: {
            label: "plugins.github.sections.sponsors.config.sponsors_max.label",
            description: "plugins.github.sections.sponsors.config.sponsors_max.description",
            tooltip: "plugins.github.sections.sponsors.config.sponsors_max.tooltip"
          }
        }
        ]
      },
      {
        id: "people",
        name: "People",
        description: "Your followers, or who starred a repository you administer",
        i18nKey: {
          name: "plugins.github.sections.people.name",
          description: "plugins.github.sections.people.description"
        },
        configOptions: [
        {
          key: "people_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.people.config.people_hide_title.label"
          }
        },
        {
          key: "people_title",
          label: "Title",
          type: "string",
          defaultValue: "People",
          i18nKey: {
            label: "plugins.github.sections.people.config.people_title.label",
            defaultValue: "plugins.github.sections.people.config.people_title.defaultValue"
          }
        },
        {
          key: "people_type",
          label: "Type",
          type: "select",
          defaultValue: "profile",
          tooltip: "Select 'Profile' to show user followers, or 'Repository' to show who starred a repository. The account of your token has to administer that repository: GitHub gives the list to no one else.",
          options: [
            { value: "profile", label: "Profile (followers)" },
            { value: "repository", label: "Repository (stargazers, only if you administer it)" }
          ],
          i18nKey: {
            label: "plugins.github.sections.people.config.people_type.label",
            tooltip: "plugins.github.sections.people.config.people_type.tooltip",
            options: {
              "profile": "plugins.github.sections.people.config.people_type.options.profile",
              "repository": "plugins.github.sections.people.config.people_type.options.repository"
            }
          }
        },
        {
          key: "people_repository",
          label: "Repository you administer (only for repository type)",
          type: "string",
          defaultValue: "",
          description: "Format: owner/repo (e.g., 'octocat/Hello-World')",
          tooltip: "Required when type is 'repository'. Enter the repository in the format 'owner/repo'. The account of your token has to administer it.",
          i18nKey: {
            label: "plugins.github.sections.people.config.people_repository.label",
            description: "plugins.github.sections.people.config.people_repository.description",
            tooltip: "plugins.github.sections.people.config.people_repository.tooltip"
          }
        },
        {
          key: "people_max",
          label: "Maximum people",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 people",
          tooltip: "Maximum number of people to display. People are ordered by most recent interaction.",
          i18nKey: {
            label: "plugins.github.sections.people.config.people_max.label",
            description: "plugins.github.sections.people.config.people_max.description",
            tooltip: "plugins.github.sections.people.config.people_max.tooltip"
          }
        }
        ]
      },
      {
        id: "repository_contributors",
        name: "Repository Contributors",
        description: "Contributors to a repository",
        i18nKey: {
          name: "plugins.github.sections.repository_contributors.name",
          description: "plugins.github.sections.repository_contributors.description"
        },
        configOptions: [
        {
          key: "repository_contributors_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.github.sections.repository_contributors.config.repository_contributors_hide_title.label"
          }
        },
        {
          key: "repository_contributors_title",
          label: "Title",
          type: "string",
          defaultValue: "Contributors",
          i18nKey: {
            label: "plugins.github.sections.repository_contributors.config.repository_contributors_title.label",
            defaultValue: "plugins.github.sections.repository_contributors.config.repository_contributors_title.defaultValue"
          }
        },
        {
          key: "repository_contributors_repository",
          label: "Repository",
          type: "string",
          defaultValue: "",
          description: "Format: owner/repo (e.g., 'octocat/Hello-World')",
          tooltip: "Enter the repository in the format 'owner/repo'. This field is required.",
          i18nKey: {
            label: "plugins.github.sections.repository_contributors.config.repository_contributors_repository.label",
            description: "plugins.github.sections.repository_contributors.config.repository_contributors_repository.description",
            tooltip: "plugins.github.sections.repository_contributors.config.repository_contributors_repository.tooltip"
          }
        },
        {
          key: "repository_contributors_max",
          label: "Maximum contributors",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 contributors",
          tooltip: "Maximum number of contributors to display. Contributors are ordered by total contributions (most contributions first).",
          i18nKey: {
            label: "plugins.github.sections.repository_contributors.config.repository_contributors_max.label",
            description: "plugins.github.sections.repository_contributors.config.repository_contributors_max.description",
            tooltip: "plugins.github.sections.repository_contributors.config.repository_contributors_max.tooltip"
          }
        }
        ]
      },
      {
        id: "custom",
        name: "Custom",
        description: "Your own drawing, filled with your data on every update",
        i18nKey: {
          name: "plugins.github.sections.custom.name",
          description: "plugins.github.sections.custom.description"
        },
        configOptions: [
        {
          key: "custom_design",
          label: "Drawing",
          type: "select",
          defaultValue: "city",
          options: [
            { value: "city", label: "City" },
            { value: "aquarium", label: "Aquarium" },
            { value: "garden", label: "Garden" },
            { value: "own", label: "My own drawing" }
          ],
          i18nKey: {
            label: "plugins.github.sections.custom.config.custom_design.label",
            options: {
              "city": "plugins.github.sections.custom.config.custom_design.options.city",
              "aquarium": "plugins.github.sections.custom.config.custom_design.options.aquarium",
              "garden": "plugins.github.sections.custom.config.custom_design.options.garden",
              "own": "plugins.github.sections.custom.config.custom_design.options.own"
            }
          }
        },
        {
          key: "custom_svg",
          label: "Your drawing",
          type: "drawing",
          description: "An SVG where the names of your data, in double braces, become your numbers.",
          i18nKey: {
            label: "plugins.github.sections.custom.config.custom_svg.label",
            description: "plugins.github.sections.custom.config.custom_svg.description"
          }
        },
        {
          key: "custom_svg_narrow",
          label: "Your drawing for phones",
          type: "drawing",
          description: "Shown in a README on a narrow screen",
          i18nKey: {
            label: "plugins.github.sections.custom.config.custom_svg_narrow.label",
            description: "plugins.github.sections.custom.config.custom_svg_narrow.description"
          }
        },
        {
          key: "custom_fields",
          label: "Settings of the drawing",
          type: "drawing-fields",
          i18nKey: {
            label: "plugins.github.sections.custom.config.custom_fields.label"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.github.displayName",
      description: "plugins.github.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "octocat",
      "sections": [
        "profile",
        "activity"
      ]
    },
  },

  github_repo: {
    name: "github_repo",
    displayName: "Repository",
    description: "Show a card with stats for a single GitHub repository",
    category: "repository",
    icon: "BookMarked",
    requiredFields: ["owner","repo"],
    essentialConfigKeys: ["pat"],
    essentialConfigKeysMetadata: [
        {
          key: "pat",
          label: "GitHub Classic Token",
          type: "password",
          placeholder: "ghp_...",
          description: "Reuses the same token configured for the GitHub plugin, if you already have one. No scopes needed for a public repository. The Traffic section needs push access to the repository and the 'repo' scope.",
          helpUrl: "https://github.com/settings/tokens/new?description=WeebProfile%20GitHub%20Plugin&default_expires_at=none",
          docKey: "github.pat",
          i18nKey: {
            label: "plugins.github_repo.essentialConfig.pat.label",
            placeholder: "plugins.github_repo.essentialConfig.pat.placeholder",
            description: "plugins.github_repo.essentialConfig.pat.description"
          }
        }
    ],
    sections: [
      {
        id: "banner",
        name: "Banner",
        description: "Repository header card: name, description and key metadata, tinted by the theme highlight",
        i18nKey: {
          name: "plugins.github_repo.sections.banner.name",
          description: "plugins.github_repo.sections.banner.description"
        },
        configOptions: [
        {
          key: "banner_variant",
          label: "Style",
          type: "select",
          defaultValue: "hero",
          description: "Choose the banner layout",
          options: [
            { value: "hero", label: "Hero (accent bar, big name, description and meta row)" },
            { value: "minimal", label: "Minimal (single row with mark, name and stars)" },
            { value: "split", label: "Split (content left, star panel with growth right)" },
            { value: "display", label: "Display (giant typography with ghost letter)" },
            { value: "centered", label: "Centered (soft radial glow, everything centered)" },
            { value: "centered_dark", label: "Centered Dark (technical grid + highlight glow)" },
            { value: "centered_gradient", label: "Centered Gradient (full highlight gradient, white chips)" },
            { value: "dark", label: "Dark (fixed dark card with highlight bar)" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_variant.label",
            description: "plugins.github_repo.sections.banner.config.banner_variant.description",
            options: {
              "hero": "plugins.github_repo.sections.banner.config.banner_variant.options.hero",
              "minimal": "plugins.github_repo.sections.banner.config.banner_variant.options.minimal",
              "split": "plugins.github_repo.sections.banner.config.banner_variant.options.split",
              "display": "plugins.github_repo.sections.banner.config.banner_variant.options.display",
              "centered": "plugins.github_repo.sections.banner.config.banner_variant.options.centered",
              "centered_dark": "plugins.github_repo.sections.banner.config.banner_variant.options.centered_dark",
              "centered_gradient": "plugins.github_repo.sections.banner.config.banner_variant.options.centered_gradient",
              "dark": "plugins.github_repo.sections.banner.config.banner_variant.options.dark"
            }
          }
        },
        {
          key: "banner_title",
          label: "Custom title",
          type: "string",
          defaultValue: "",
          description: "Replaces the repository name in the banner",
          tooltip: "Leave empty to use the repository name from GitHub.",
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_title.label",
            description: "plugins.github_repo.sections.banner.config.banner_title.description",
            tooltip: "plugins.github_repo.sections.banner.config.banner_title.tooltip"
          }
        },
        {
          key: "banner_description",
          label: "Custom description",
          type: "string",
          defaultValue: "",
          description: "Replaces the repository description in the banner",
          tooltip: "Leave empty to use the repository description from GitHub.",
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_description.label",
            description: "plugins.github_repo.sections.banner.config.banner_description.description",
            tooltip: "plugins.github_repo.sections.banner.config.banner_description.tooltip"
          }
        },
        {
          key: "banner_eyebrow",
          label: "Custom label",
          type: "string",
          defaultValue: "",
          description: "Replaces the small line above the title (e.g. \"weebprofile / open source\")",
          tooltip: "Only the Split, Display, Centered and Centered Dark styles have this line. Leave empty to use the default label.",
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_eyebrow.label",
            description: "plugins.github_repo.sections.banner.config.banner_eyebrow.description",
            tooltip: "plugins.github_repo.sections.banner.config.banner_eyebrow.tooltip"
          }
        },
        {
          key: "banner_show_description",
          label: "Show description",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_show_description.label"
          }
        },
        {
          key: "banner_show_languages",
          label: "Show primary language",
          type: "boolean",
          defaultValue: true,
          tooltip: "Shows the primary language dot in the meta row (Hero and Display styles).",
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_show_languages.label",
            tooltip: "plugins.github_repo.sections.banner.config.banner_show_languages.tooltip"
          }
        },
        {
          key: "banner_show_owner",
          label: "Show owner",
          type: "boolean",
          defaultValue: true,
          tooltip: "Shows the owner login (e.g. \"weebprofile /\") before the repository name.",
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_show_owner.label",
            tooltip: "plugins.github_repo.sections.banner.config.banner_show_owner.tooltip"
          }
        },
        {
          key: "banner_show_avatar",
          label: "Show avatar",
          type: "boolean",
          defaultValue: true,
          tooltip: "Shows the owner avatar / repository mark (Hero, Minimal and Dark styles).",
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_show_avatar.label",
            tooltip: "plugins.github_repo.sections.banner.config.banner_show_avatar.tooltip"
          }
        },
        {
          key: "banner_image",
          label: "Custom image (URL)",
          type: "string",
          defaultValue: "",
          description: "Optional image URL (project logo etc.) shown instead of the repository mark",
          tooltip: "Embedded into the SVG at generation time, since an SVG shown as an image in a README cannot load external URLs. Leave empty to use the owner avatar.",
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.banner_image.label",
            description: "plugins.github_repo.sections.banner.config.banner_image.description",
            tooltip: "plugins.github_repo.sections.banner.config.banner_image.tooltip"
          }
        },
        {
          key: "content_size",
          label: "Size",
          type: "select",
          defaultValue: "md",
          tooltip: "Scales font size, icons, chart and spacing together.",
          options: [
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium (default)" },
            { value: "lg", label: "Large" },
            { value: "xl", label: "Extra large" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.banner.config.content_size.label",
            tooltip: "plugins.github_repo.sections.banner.config.content_size.tooltip",
            options: {
              "sm": "plugins.github_repo.sections.banner.config.content_size.options.sm",
              "md": "plugins.github_repo.sections.banner.config.content_size.options.md",
              "lg": "plugins.github_repo.sections.banner.config.content_size.options.lg",
              "xl": "plugins.github_repo.sections.banner.config.content_size.options.xl"
            }
          }
        }
        ]
      },
      {
        id: "stats",
        name: "Stats",
        description: "Stars, forks, issues and watchers",
        i18nKey: {
          name: "plugins.github_repo.sections.stats.name",
          description: "plugins.github_repo.sections.stats.description"
        },
        configOptions: [
        {
          key: "stats_variant",
          label: "Style",
          type: "select",
          defaultValue: "grid",
          options: [
            { value: "grid", label: "Grid (four cells with thin dividers)" },
            { value: "inline", label: "Inline (single strip with growth)" },
            { value: "sparkstats", label: "Sparkstats (grid with star sparkline)" },
            { value: "featured", label: "Featured (highlighted stars block)" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.stats.config.stats_variant.label",
            options: {
              "grid": "plugins.github_repo.sections.stats.config.stats_variant.options.grid",
              "inline": "plugins.github_repo.sections.stats.config.stats_variant.options.inline",
              "sparkstats": "plugins.github_repo.sections.stats.config.stats_variant.options.sparkstats",
              "featured": "plugins.github_repo.sections.stats.config.stats_variant.options.featured"
            }
          }
        },
        {
          key: "content_size",
          label: "Size",
          type: "select",
          defaultValue: "md",
          tooltip: "Scales font size, icons, chart and spacing together.",
          options: [
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium (default)" },
            { value: "lg", label: "Large" },
            { value: "xl", label: "Extra large" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.stats.config.content_size.label",
            tooltip: "plugins.github_repo.sections.stats.config.content_size.tooltip",
            options: {
              "sm": "plugins.github_repo.sections.stats.config.content_size.options.sm",
              "md": "plugins.github_repo.sections.stats.config.content_size.options.md",
              "lg": "plugins.github_repo.sections.stats.config.content_size.options.lg",
              "xl": "plugins.github_repo.sections.stats.config.content_size.options.xl"
            }
          }
        }
        ]
      },
      {
        id: "star_graph",
        name: "Star Growth Graph",
        description: "A real graph of the repository's star growth over time",
        i18nKey: {
          name: "plugins.github_repo.sections.star_graph.name",
          description: "plugins.github_repo.sections.star_graph.description"
        },
        configOptions: [
        {
          key: "star_graph_variant",
          label: "Style",
          type: "select",
          defaultValue: "area",
          options: [
            { value: "area", label: "Area (filled curve with live point)" },
            { value: "bars", label: "Bars (growth per period, fading in)" },
            { value: "milestones", label: "Milestones (progress ruler with real marks)" },
            { value: "sparkline", label: "Sparkline (compact row, count + trend)" },
            { value: "steps", label: "Steps (staircase line)" },
            { value: "dots", label: "Dots (sampled points over dashed grid)" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.star_graph.config.star_graph_variant.label",
            options: {
              "area": "plugins.github_repo.sections.star_graph.config.star_graph_variant.options.area",
              "bars": "plugins.github_repo.sections.star_graph.config.star_graph_variant.options.bars",
              "milestones": "plugins.github_repo.sections.star_graph.config.star_graph_variant.options.milestones",
              "sparkline": "plugins.github_repo.sections.star_graph.config.star_graph_variant.options.sparkline",
              "steps": "plugins.github_repo.sections.star_graph.config.star_graph_variant.options.steps",
              "dots": "plugins.github_repo.sections.star_graph.config.star_graph_variant.options.dots"
            }
          }
        },
        {
          key: "content_size",
          label: "Size",
          type: "select",
          defaultValue: "md",
          tooltip: "Scales font size, icons, chart and spacing together.",
          options: [
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium (default)" },
            { value: "lg", label: "Large" },
            { value: "xl", label: "Extra large" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.star_graph.config.content_size.label",
            tooltip: "plugins.github_repo.sections.star_graph.config.content_size.tooltip",
            options: {
              "sm": "plugins.github_repo.sections.star_graph.config.content_size.options.sm",
              "md": "plugins.github_repo.sections.star_graph.config.content_size.options.md",
              "lg": "plugins.github_repo.sections.star_graph.config.content_size.options.lg",
              "xl": "plugins.github_repo.sections.star_graph.config.content_size.options.xl"
            }
          }
        }
        ]
      },
      {
        id: "languages",
        name: "Technologies",
        description: "Language/technology breakdown, by bytes of code",
        i18nKey: {
          name: "plugins.github_repo.sections.languages.name",
          description: "plugins.github_repo.sections.languages.description"
        },
        configOptions: [
        {
          key: "max_languages",
          label: "Maximum languages",
          type: "number",
          defaultValue: 5,
          min: 0,
          max: 5,
          step: 1,
          tooltip: "Languages beyond this limit are omitted from the breakdown.",
          i18nKey: {
            label: "plugins.github_repo.sections.languages.config.max_languages.label",
            tooltip: "plugins.github_repo.sections.languages.config.max_languages.tooltip"
          }
        },
        {
          key: "languages_variant",
          label: "Style",
          type: "select",
          defaultValue: "spectrum",
          options: [
            { value: "spectrum", label: "Spectrum (segmented bar + legend)" },
            { value: "bars", label: "Bars (one row per language)" },
            { value: "donut", label: "Donut (ring chart + legend column)" },
            { value: "blocks", label: "Blocks (proportional mosaic)" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.languages.config.languages_variant.label",
            options: {
              "spectrum": "plugins.github_repo.sections.languages.config.languages_variant.options.spectrum",
              "bars": "plugins.github_repo.sections.languages.config.languages_variant.options.bars",
              "donut": "plugins.github_repo.sections.languages.config.languages_variant.options.donut",
              "blocks": "plugins.github_repo.sections.languages.config.languages_variant.options.blocks"
            }
          }
        },
        {
          key: "content_size",
          label: "Size",
          type: "select",
          defaultValue: "md",
          tooltip: "Scales font size, icons, chart and spacing together.",
          options: [
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium (default)" },
            { value: "lg", label: "Large" },
            { value: "xl", label: "Extra large" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.languages.config.content_size.label",
            tooltip: "plugins.github_repo.sections.languages.config.content_size.tooltip",
            options: {
              "sm": "plugins.github_repo.sections.languages.config.content_size.options.sm",
              "md": "plugins.github_repo.sections.languages.config.content_size.options.md",
              "lg": "plugins.github_repo.sections.languages.config.content_size.options.lg",
              "xl": "plugins.github_repo.sections.languages.config.content_size.options.xl"
            }
          }
        }
        ]
      },
      {
        id: "topics",
        name: "Topics",
        description: "Repository topic tags",
        i18nKey: {
          name: "plugins.github_repo.sections.topics.name",
          description: "plugins.github_repo.sections.topics.description"
        },
        configOptions: [
        {
          key: "max_topics",
          label: "Maximum topics",
          type: "number",
          defaultValue: 6,
          min: 0,
          max: 6,
          step: 1,
          description: "Maximum 6 topics",
          tooltip: "Topics beyond this limit are summarized as '+N'.",
          i18nKey: {
            label: "plugins.github_repo.sections.topics.config.max_topics.label",
            description: "plugins.github_repo.sections.topics.config.max_topics.description",
            tooltip: "plugins.github_repo.sections.topics.config.max_topics.tooltip"
          }
        },
        {
          key: "topics_variant",
          label: "Style",
          type: "select",
          defaultValue: "chips",
          options: [
            { value: "chips", label: "Chips (soft highlight pills)" },
            { value: "cloud", label: "Cloud (mixed weights, centered)" },
            { value: "hash", label: "Hash (#hashtags as colored text)" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.topics.config.topics_variant.label",
            options: {
              "chips": "plugins.github_repo.sections.topics.config.topics_variant.options.chips",
              "cloud": "plugins.github_repo.sections.topics.config.topics_variant.options.cloud",
              "hash": "plugins.github_repo.sections.topics.config.topics_variant.options.hash"
            }
          }
        },
        {
          key: "content_size",
          label: "Size",
          type: "select",
          defaultValue: "md",
          tooltip: "Scales font size, icons, chart and spacing together.",
          options: [
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium (default)" },
            { value: "lg", label: "Large" },
            { value: "xl", label: "Extra large" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.topics.config.content_size.label",
            tooltip: "plugins.github_repo.sections.topics.config.content_size.tooltip",
            options: {
              "sm": "plugins.github_repo.sections.topics.config.content_size.options.sm",
              "md": "plugins.github_repo.sections.topics.config.content_size.options.md",
              "lg": "plugins.github_repo.sections.topics.config.content_size.options.lg",
              "xl": "plugins.github_repo.sections.topics.config.content_size.options.xl"
            }
          }
        }
        ]
      },
      {
        id: "overview",
        name: "Overview",
        description: "Single combined card: identity, meta row, star count and growth chart",
        i18nKey: {
          name: "plugins.github_repo.sections.overview.name",
          description: "plugins.github_repo.sections.overview.description"
        },
        configOptions: [
        {
          key: "content_size",
          label: "Size",
          type: "select",
          defaultValue: "md",
          tooltip: "Scales font size, icons, chart and spacing together.",
          options: [
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium (default)" },
            { value: "lg", label: "Large" },
            { value: "xl", label: "Extra large" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.overview.config.content_size.label",
            tooltip: "plugins.github_repo.sections.overview.config.content_size.tooltip",
            options: {
              "sm": "plugins.github_repo.sections.overview.config.content_size.options.sm",
              "md": "plugins.github_repo.sections.overview.config.content_size.options.md",
              "lg": "plugins.github_repo.sections.overview.config.content_size.options.lg",
              "xl": "plugins.github_repo.sections.overview.config.content_size.options.xl"
            }
          }
        }
        ]
      },
      {
        id: "traffic",
        name: "Traffic",
        description: "Views and unique visitors per day over GitHub's last 14 days. Only works for repositories the token's account can push to.",
        i18nKey: {
          name: "plugins.github_repo.sections.traffic.name",
          description: "plugins.github_repo.sections.traffic.description"
        },
        configOptions: [
        {
          key: "traffic_show_clones",
          label: "Show clones",
          type: "boolean",
          defaultValue: false,
          tooltip: "Adds the clones and unique cloners of the last 14 days, with a bar per day.",
          i18nKey: {
            label: "plugins.github_repo.sections.traffic.config.traffic_show_clones.label",
            tooltip: "plugins.github_repo.sections.traffic.config.traffic_show_clones.tooltip"
          }
        },
        {
          key: "traffic_show_referrers",
          label: "Show top referrers",
          type: "boolean",
          defaultValue: false,
          tooltip: "The sites that sent the most views (GitHub lists the top 10).",
          i18nKey: {
            label: "plugins.github_repo.sections.traffic.config.traffic_show_referrers.label",
            tooltip: "plugins.github_repo.sections.traffic.config.traffic_show_referrers.tooltip"
          }
        },
        {
          key: "traffic_show_paths",
          label: "Show top paths",
          type: "boolean",
          defaultValue: false,
          tooltip: "The pages of the repository with the most views (GitHub lists the top 10).",
          i18nKey: {
            label: "plugins.github_repo.sections.traffic.config.traffic_show_paths.label",
            tooltip: "plugins.github_repo.sections.traffic.config.traffic_show_paths.tooltip"
          }
        },
        {
          key: "traffic_max_items",
          label: "Maximum referrers and paths",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 10,
          step: 1,
          tooltip: "Rows shown in each list.",
          i18nKey: {
            label: "plugins.github_repo.sections.traffic.config.traffic_max_items.label",
            tooltip: "plugins.github_repo.sections.traffic.config.traffic_max_items.tooltip"
          }
        },
        {
          key: "content_size",
          label: "Size",
          type: "select",
          defaultValue: "md",
          tooltip: "Scales font size, icons, chart and spacing together.",
          options: [
            { value: "sm", label: "Small" },
            { value: "md", label: "Medium (default)" },
            { value: "lg", label: "Large" },
            { value: "xl", label: "Extra large" }
          ],
          i18nKey: {
            label: "plugins.github_repo.sections.traffic.config.content_size.label",
            tooltip: "plugins.github_repo.sections.traffic.config.content_size.tooltip",
            options: {
              "sm": "plugins.github_repo.sections.traffic.config.content_size.options.sm",
              "md": "plugins.github_repo.sections.traffic.config.content_size.options.md",
              "lg": "plugins.github_repo.sections.traffic.config.content_size.options.lg",
              "xl": "plugins.github_repo.sections.traffic.config.content_size.options.xl"
            }
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.github_repo.displayName",
      description: "plugins.github_repo.description"
    },
    exampleConfig: {},
  },

  lastfm: {
    name: "lastfm",
    displayName: "LastFM",
    description: "Show your LastFM music statistics. Needs a paid Last.fm Pro account",
    category: "music",
    icon: "Music",
    requiredFields: ["username"],
    essentialConfigKeys: ["apiKey","username"],
    essentialConfigKeysMetadata: [
        {
          key: "apiKey",
          label: "LastFM API Key (Pro account)",
          type: "password",
          placeholder: "your-api-key",
          description: "The key has to come from an account with an active Last.fm Pro subscription. Last.fm stopped answering every other key on December 1, 2026. The ListenBrainz plugin has the same sections and is free.",
          helpUrl: "https://www.last.fm/api/account/create",
          docKey: "lastfm.apiKey",
          i18nKey: {
            label: "plugins.lastfm.essentialConfig.apiKey.label",
            placeholder: "plugins.lastfm.essentialConfig.apiKey.placeholder",
            description: "plugins.lastfm.essentialConfig.apiKey.description"
          }
        },
        {
          key: "username",
          label: "LastFM Username",
          type: "text",
          placeholder: "your-username",
          description: "Your LastFM username",
          helpUrl: "https://www.last.fm/",
          docKey: "lastfm.username",
          i18nKey: {
            label: "plugins.lastfm.essentialConfig.username.label",
            placeholder: "plugins.lastfm.essentialConfig.username.placeholder",
            description: "plugins.lastfm.essentialConfig.username.description"
          }
        }
    ],
    sections: [
      {
        id: "recent_tracks",
        name: "Recent Tracks",
        description: "Recent tracks listened",
        i18nKey: {
          name: "plugins.lastfm.sections.recent_tracks.name",
          description: "plugins.lastfm.sections.recent_tracks.description"
        },
        configOptions: [
        {
          key: "recent_tracks_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lastfm.sections.recent_tracks.config.recent_tracks_hide_title.label"
          }
        },
        {
          key: "recent_tracks_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Tracks",
          i18nKey: {
            label: "plugins.lastfm.sections.recent_tracks.config.recent_tracks_title.label",
            defaultValue: "plugins.lastfm.sections.recent_tracks.config.recent_tracks_title.defaultValue"
          }
        },
        {
          key: "recent_tracks_max",
          label: "Maximum tracks",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 tracks",
          tooltip: "Maximum number of recent tracks to display. Tracks are ordered by most recently played.",
          i18nKey: {
            label: "plugins.lastfm.sections.recent_tracks.config.recent_tracks_max.label",
            description: "plugins.lastfm.sections.recent_tracks.config.recent_tracks_max.description",
            tooltip: "plugins.lastfm.sections.recent_tracks.config.recent_tracks_max.tooltip"
          }
        }
        ]
      },
      {
        id: "statistics",
        name: "Statistics",
        description: "General statistics from LastFM",
        i18nKey: {
          name: "plugins.lastfm.sections.statistics.name",
          description: "plugins.lastfm.sections.statistics.description"
        },
        configOptions: [
        {
          key: "statistics_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lastfm.sections.statistics.config.statistics_hide_title.label"
          }
        },
        {
          key: "statistics_title",
          label: "Title",
          type: "string",
          defaultValue: "Statistics",
          i18nKey: {
            label: "plugins.lastfm.sections.statistics.config.statistics_title.label",
            defaultValue: "plugins.lastfm.sections.statistics.config.statistics_title.defaultValue"
          }
        },
        {
          key: "statistics_hide_featured_track",
          label: "Hide featured track",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lastfm.sections.statistics.config.statistics_hide_featured_track.label"
          }
        }
        ]
      },
      {
        id: "top_artists",
        name: "Top Artists",
        description: "Most listened artists",
        i18nKey: {
          name: "plugins.lastfm.sections.top_artists.name",
          description: "plugins.lastfm.sections.top_artists.description"
        },
        configOptions: [
        {
          key: "top_artists_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lastfm.sections.top_artists.config.top_artists_hide_title.label"
          }
        },
        {
          key: "top_artists_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Artists",
          i18nKey: {
            label: "plugins.lastfm.sections.top_artists.config.top_artists_title.label",
            defaultValue: "plugins.lastfm.sections.top_artists.config.top_artists_title.defaultValue"
          }
        },
        {
          key: "top_artists_max",
          label: "Maximum artists",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 artists",
          tooltip: "Maximum number of top artists to display. Artists are ordered by total play count (most played first).",
          i18nKey: {
            label: "plugins.lastfm.sections.top_artists.config.top_artists_max.label",
            description: "plugins.lastfm.sections.top_artists.config.top_artists_max.description",
            tooltip: "plugins.lastfm.sections.top_artists.config.top_artists_max.tooltip"
          }
        },
        {
          key: "top_artists_style",
          label: "Display style",
          type: "select",
          defaultValue: "grid",
          options: [
            { value: "grid", label: "Grid" },
            { value: "list", label: "List" },
            { value: "default", label: "Default (Grid)" }
          ],
          i18nKey: {
            label: "plugins.lastfm.sections.top_artists.config.top_artists_style.label",
            options: {
              "grid": "plugins.lastfm.sections.top_artists.config.top_artists_style.options.grid",
              "list": "plugins.lastfm.sections.top_artists.config.top_artists_style.options.list",
              "default": "plugins.lastfm.sections.top_artists.config.top_artists_style.options.default"
            }
          }
        },
        {
          key: "top_artists_period",
          label: "Period",
          type: "select",
          defaultValue: "overall",
          options: [
            { value: "overall", label: "All time" },
            { value: "7day", label: "Last 7 days" },
            { value: "1month", label: "Last month" },
            { value: "3month", label: "Last 3 months" },
            { value: "6month", label: "Last 6 months" },
            { value: "12month", label: "Last year" }
          ],
          i18nKey: {
            label: "plugins.lastfm.sections.top_artists.config.top_artists_period.label",
            options: {
              "overall": "plugins.lastfm.sections.top_artists.config.top_artists_period.options.overall",
              "7day": "plugins.lastfm.sections.top_artists.config.top_artists_period.options.7day",
              "1month": "plugins.lastfm.sections.top_artists.config.top_artists_period.options.1month",
              "3month": "plugins.lastfm.sections.top_artists.config.top_artists_period.options.3month",
              "6month": "plugins.lastfm.sections.top_artists.config.top_artists_period.options.6month",
              "12month": "plugins.lastfm.sections.top_artists.config.top_artists_period.options.12month"
            }
          }
        }
        ]
      },
      {
        id: "top_albums",
        name: "Top Albums",
        description: "Most listened albums",
        i18nKey: {
          name: "plugins.lastfm.sections.top_albums.name",
          description: "plugins.lastfm.sections.top_albums.description"
        },
        configOptions: [
        {
          key: "top_albums_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lastfm.sections.top_albums.config.top_albums_hide_title.label"
          }
        },
        {
          key: "top_albums_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Albums",
          i18nKey: {
            label: "plugins.lastfm.sections.top_albums.config.top_albums_title.label",
            defaultValue: "plugins.lastfm.sections.top_albums.config.top_albums_title.defaultValue"
          }
        },
        {
          key: "top_albums_max",
          label: "Maximum albums",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 albums",
          tooltip: "Maximum number of top albums to display. Albums are ordered by total play count (most played first).",
          i18nKey: {
            label: "plugins.lastfm.sections.top_albums.config.top_albums_max.label",
            description: "plugins.lastfm.sections.top_albums.config.top_albums_max.description",
            tooltip: "plugins.lastfm.sections.top_albums.config.top_albums_max.tooltip"
          }
        },
        {
          key: "top_albums_style",
          label: "Display style",
          type: "select",
          defaultValue: "grid",
          tooltip: "Choose how to display the albums: Grid shows album covers in a grid layout, List shows a compact list format.",
          options: [
            { value: "grid", label: "Grid" },
            { value: "list", label: "List" },
            { value: "default", label: "Default (Grid)" }
          ],
          i18nKey: {
            label: "plugins.lastfm.sections.top_albums.config.top_albums_style.label",
            tooltip: "plugins.lastfm.sections.top_albums.config.top_albums_style.tooltip",
            options: {
              "grid": "plugins.lastfm.sections.top_albums.config.top_albums_style.options.grid",
              "list": "plugins.lastfm.sections.top_albums.config.top_albums_style.options.list",
              "default": "plugins.lastfm.sections.top_albums.config.top_albums_style.options.default"
            }
          }
        },
        {
          key: "top_albums_period",
          label: "Period",
          type: "select",
          defaultValue: "overall",
          tooltip: "Select the time period for top albums. 'All time' shows your most played albums ever, while other options show recent activity.",
          options: [
            { value: "overall", label: "All time" },
            { value: "7day", label: "Last 7 days" },
            { value: "1month", label: "Last month" },
            { value: "3month", label: "Last 3 months" },
            { value: "6month", label: "Last 6 months" },
            { value: "12month", label: "Last year" }
          ],
          i18nKey: {
            label: "plugins.lastfm.sections.top_albums.config.top_albums_period.label",
            tooltip: "plugins.lastfm.sections.top_albums.config.top_albums_period.tooltip",
            options: {
              "overall": "plugins.lastfm.sections.top_albums.config.top_albums_period.options.overall",
              "7day": "plugins.lastfm.sections.top_albums.config.top_albums_period.options.7day",
              "1month": "plugins.lastfm.sections.top_albums.config.top_albums_period.options.1month",
              "3month": "plugins.lastfm.sections.top_albums.config.top_albums_period.options.3month",
              "6month": "plugins.lastfm.sections.top_albums.config.top_albums_period.options.6month",
              "12month": "plugins.lastfm.sections.top_albums.config.top_albums_period.options.12month"
            }
          }
        }
        ]
      },
      {
        id: "top_tracks",
        name: "Top Tracks",
        description: "Most listened tracks",
        i18nKey: {
          name: "plugins.lastfm.sections.top_tracks.name",
          description: "plugins.lastfm.sections.top_tracks.description"
        },
        configOptions: [
        {
          key: "top_tracks_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lastfm.sections.top_tracks.config.top_tracks_hide_title.label"
          }
        },
        {
          key: "top_tracks_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Tracks",
          i18nKey: {
            label: "plugins.lastfm.sections.top_tracks.config.top_tracks_title.label",
            defaultValue: "plugins.lastfm.sections.top_tracks.config.top_tracks_title.defaultValue"
          }
        },
        {
          key: "top_tracks_max",
          label: "Maximum tracks",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 tracks",
          i18nKey: {
            label: "plugins.lastfm.sections.top_tracks.config.top_tracks_max.label",
            description: "plugins.lastfm.sections.top_tracks.config.top_tracks_max.description"
          }
        },
        {
          key: "top_tracks_style",
          label: "Display style",
          type: "select",
          defaultValue: "grid",
          tooltip: "Choose how to display the tracks: Grid shows track artwork in a grid layout, List shows a compact list format.",
          options: [
            { value: "grid", label: "Grid" },
            { value: "list", label: "List" },
            { value: "default", label: "Default (Grid)" }
          ],
          i18nKey: {
            label: "plugins.lastfm.sections.top_tracks.config.top_tracks_style.label",
            tooltip: "plugins.lastfm.sections.top_tracks.config.top_tracks_style.tooltip",
            options: {
              "grid": "plugins.lastfm.sections.top_tracks.config.top_tracks_style.options.grid",
              "list": "plugins.lastfm.sections.top_tracks.config.top_tracks_style.options.list",
              "default": "plugins.lastfm.sections.top_tracks.config.top_tracks_style.options.default"
            }
          }
        },
        {
          key: "top_tracks_period",
          label: "Period",
          type: "select",
          defaultValue: "overall",
          tooltip: "Select the time period for top tracks. 'All time' shows your most played tracks ever, while other options show recent activity.",
          options: [
            { value: "overall", label: "All time" },
            { value: "7day", label: "Last 7 days" },
            { value: "1month", label: "Last month" },
            { value: "3month", label: "Last 3 months" },
            { value: "6month", label: "Last 6 months" },
            { value: "12month", label: "Last year" }
          ],
          i18nKey: {
            label: "plugins.lastfm.sections.top_tracks.config.top_tracks_period.label",
            tooltip: "plugins.lastfm.sections.top_tracks.config.top_tracks_period.tooltip",
            options: {
              "overall": "plugins.lastfm.sections.top_tracks.config.top_tracks_period.options.overall",
              "7day": "plugins.lastfm.sections.top_tracks.config.top_tracks_period.options.7day",
              "1month": "plugins.lastfm.sections.top_tracks.config.top_tracks_period.options.1month",
              "3month": "plugins.lastfm.sections.top_tracks.config.top_tracks_period.options.3month",
              "6month": "plugins.lastfm.sections.top_tracks.config.top_tracks_period.options.6month",
              "12month": "plugins.lastfm.sections.top_tracks.config.top_tracks_period.options.12month"
            }
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.lastfm.displayName",
      description: "plugins.lastfm.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "exemplo",
      "sections": [
        "recent_tracks",
        "top_artists"
      ]
    },
  },

  league_of_legends: {
    name: "league_of_legends",
    displayName: "League of Legends",
    description: "Show your League of Legends rank, champions and latest matches, with the champions' art",
    category: "gaming",
    icon: "Shield",
    requiredFields: ["riot_id"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "ranked",
        name: "Rank",
        description: "Your tier over your champion's art, with LP, record and last results",
        i18nKey: {
          name: "plugins.league_of_legends.sections.ranked.name",
          description: "plugins.league_of_legends.sections.ranked.description"
        },
        configOptions: [
        {
          key: "riot_id",
          label: "Riot ID",
          type: "string",
          defaultValue: "",
          description: "Name#TAG, as the League client shows it",
          placeholder: "Player#BR1",
          required: true,
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.riot_id.label",
            description: "plugins.league_of_legends.sections.ranked.config.riot_id.description",
            placeholder: "plugins.league_of_legends.sections.ranked.config.riot_id.placeholder"
          }
        },
        {
          key: "region",
          label: "Server",
          type: "select",
          defaultValue: "auto",
          description: "The server you play on. Automatic asks your account.",
          options: [
            { value: "auto", label: "Automatic" },
            { value: "br1", label: "Brazil (BR)" },
            { value: "na1", label: "North America (NA)" },
            { value: "la1", label: "Latin America North (LAN)" },
            { value: "la2", label: "Latin America South (LAS)" },
            { value: "euw1", label: "Europe West (EUW)" },
            { value: "eun1", label: "Europe Nordic & East (EUNE)" },
            { value: "tr1", label: "Turkey (TR)" },
            { value: "ru", label: "Russia (RU)" },
            { value: "me1", label: "Middle East (ME)" },
            { value: "kr", label: "Korea (KR)" },
            { value: "jp1", label: "Japan (JP)" },
            { value: "oc1", label: "Oceania (OCE)" },
            { value: "sg2", label: "Southeast Asia (SEA)" },
            { value: "tw2", label: "Taiwan (TW)" },
            { value: "vn2", label: "Vietnam (VN)" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.region.label",
            description: "plugins.league_of_legends.sections.ranked.config.region.description",
            options: {
              "auto": "plugins.league_of_legends.sections.ranked.config.region.options.auto",
              "br1": "plugins.league_of_legends.sections.ranked.config.region.options.br1",
              "na1": "plugins.league_of_legends.sections.ranked.config.region.options.na1",
              "la1": "plugins.league_of_legends.sections.ranked.config.region.options.la1",
              "la2": "plugins.league_of_legends.sections.ranked.config.region.options.la2",
              "euw1": "plugins.league_of_legends.sections.ranked.config.region.options.euw1",
              "eun1": "plugins.league_of_legends.sections.ranked.config.region.options.eun1",
              "tr1": "plugins.league_of_legends.sections.ranked.config.region.options.tr1",
              "ru": "plugins.league_of_legends.sections.ranked.config.region.options.ru",
              "me1": "plugins.league_of_legends.sections.ranked.config.region.options.me1",
              "kr": "plugins.league_of_legends.sections.ranked.config.region.options.kr",
              "jp1": "plugins.league_of_legends.sections.ranked.config.region.options.jp1",
              "oc1": "plugins.league_of_legends.sections.ranked.config.region.options.oc1",
              "sg2": "plugins.league_of_legends.sections.ranked.config.region.options.sg2",
              "tw2": "plugins.league_of_legends.sections.ranked.config.region.options.tw2",
              "vn2": "plugins.league_of_legends.sections.ranked.config.region.options.vn2"
            }
          }
        },
        {
          key: "ranked_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.ranked_hide_title.label"
          }
        },
        {
          key: "ranked_title",
          label: "Title",
          type: "string",
          defaultValue: "Rank",
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.ranked_title.label",
            defaultValue: "plugins.league_of_legends.sections.ranked.config.ranked_title.defaultValue"
          }
        },
        {
          key: "ranked_queue",
          label: "Queue",
          type: "select",
          defaultValue: "auto",
          description: "Automatic shows Solo/Duo, or Flex when only Flex is ranked",
          tooltip: "Has no effect on the two-queue style, which shows both.",
          options: [
            { value: "auto", label: "Solo/Duo, or Flex" },
            { value: "solo", label: "Solo/Duo" },
            { value: "flex", label: "Flex" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.ranked_queue.label",
            description: "plugins.league_of_legends.sections.ranked.config.ranked_queue.description",
            tooltip: "plugins.league_of_legends.sections.ranked.config.ranked_queue.tooltip",
            options: {
              "auto": "plugins.league_of_legends.sections.ranked.config.ranked_queue.options.auto",
              "solo": "plugins.league_of_legends.sections.ranked.config.ranked_queue.options.solo",
              "flex": "plugins.league_of_legends.sections.ranked.config.ranked_queue.options.flex"
            }
          }
        },
        {
          key: "ranked_style",
          label: "Style",
          type: "select",
          defaultValue: "banner",
          tooltip: "Has no effect in the terminal style. There, Both queues still prints the two ranks.",
          options: [
            { value: "banner", label: "Banner" },
            { value: "emblem", label: "Emblem" },
            { value: "queues", label: "Both queues" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.ranked_style.label",
            tooltip: "plugins.league_of_legends.sections.ranked.config.ranked_style.tooltip",
            options: {
              "banner": "plugins.league_of_legends.sections.ranked.config.ranked_style.options.banner",
              "emblem": "plugins.league_of_legends.sections.ranked.config.ranked_style.options.emblem",
              "queues": "plugins.league_of_legends.sections.ranked.config.ranked_style.options.queues"
            }
          }
        },
        {
          key: "ranked_champion",
          label: "Banner champion",
          type: "string",
          defaultValue: "",
          description: "The champion behind the banner. Empty: the one with the most mastery.",
          placeholder: "Ahri",
          tooltip: "Only the banner style draws it.",
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.ranked_champion.label",
            description: "plugins.league_of_legends.sections.ranked.config.ranked_champion.description",
            tooltip: "plugins.league_of_legends.sections.ranked.config.ranked_champion.tooltip",
            placeholder: "plugins.league_of_legends.sections.ranked.config.ranked_champion.placeholder"
          }
        },
        {
          key: "ranked_show_form",
          label: "Show last results",
          type: "boolean",
          defaultValue: true,
          description: "The last 10 games of that queue as dots",
          tooltip: "Has no effect on the two-queue style.",
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.ranked_show_form.label",
            description: "plugins.league_of_legends.sections.ranked.config.ranked_show_form.description",
            tooltip: "plugins.league_of_legends.sections.ranked.config.ranked_show_form.tooltip"
          }
        },
        {
          key: "ranked_show_level",
          label: "Show level",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.league_of_legends.sections.ranked.config.ranked_show_level.label"
          }
        }
        ]
      },
      {
        id: "mastery",
        name: "Champion Mastery",
        description: "Your champions with the most mastery",
        i18nKey: {
          name: "plugins.league_of_legends.sections.mastery.name",
          description: "plugins.league_of_legends.sections.mastery.description"
        },
        configOptions: [
        {
          key: "mastery_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.league_of_legends.sections.mastery.config.mastery_hide_title.label"
          }
        },
        {
          key: "mastery_title",
          label: "Title",
          type: "string",
          defaultValue: "Champion Mastery",
          i18nKey: {
            label: "plugins.league_of_legends.sections.mastery.config.mastery_title.label",
            defaultValue: "plugins.league_of_legends.sections.mastery.config.mastery_title.defaultValue"
          }
        },
        {
          key: "mastery_style",
          label: "Style",
          type: "select",
          defaultValue: "cards",
          tooltip: "Has no effect in the terminal style.",
          options: [
            { value: "cards", label: "Cards" },
            { value: "podium", label: "Podium" },
            { value: "list", label: "List" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.mastery.config.mastery_style.label",
            tooltip: "plugins.league_of_legends.sections.mastery.config.mastery_style.tooltip",
            options: {
              "cards": "plugins.league_of_legends.sections.mastery.config.mastery_style.options.cards",
              "podium": "plugins.league_of_legends.sections.mastery.config.mastery_style.options.podium",
              "list": "plugins.league_of_legends.sections.mastery.config.mastery_style.options.list"
            }
          }
        },
        {
          key: "mastery_max",
          label: "Maximum champions",
          type: "number",
          defaultValue: 4,
          min: 1,
          max: 10,
          tooltip: "The podium always shows three.",
          i18nKey: {
            label: "plugins.league_of_legends.sections.mastery.config.mastery_max.label",
            tooltip: "plugins.league_of_legends.sections.mastery.config.mastery_max.tooltip"
          }
        }
        ]
      },
      {
        id: "best_champions",
        name: "Best Win Rates",
        description: "The champions you win with most in your latest games",
        i18nKey: {
          name: "plugins.league_of_legends.sections.best_champions.name",
          description: "plugins.league_of_legends.sections.best_champions.description"
        },
        configOptions: [
        {
          key: "best_champions_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.league_of_legends.sections.best_champions.config.best_champions_hide_title.label"
          }
        },
        {
          key: "best_champions_title",
          label: "Title",
          type: "string",
          defaultValue: "Best Win Rates",
          i18nKey: {
            label: "plugins.league_of_legends.sections.best_champions.config.best_champions_title.label",
            defaultValue: "plugins.league_of_legends.sections.best_champions.config.best_champions_title.defaultValue"
          }
        },
        {
          key: "best_champions_style",
          label: "Style",
          type: "select",
          defaultValue: "cards",
          tooltip: "Has no effect in the terminal style.",
          options: [
            { value: "cards", label: "Cards" },
            { value: "podium", label: "Podium" },
            { value: "list", label: "List" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.best_champions.config.best_champions_style.label",
            tooltip: "plugins.league_of_legends.sections.best_champions.config.best_champions_style.tooltip",
            options: {
              "cards": "plugins.league_of_legends.sections.best_champions.config.best_champions_style.options.cards",
              "podium": "plugins.league_of_legends.sections.best_champions.config.best_champions_style.options.podium",
              "list": "plugins.league_of_legends.sections.best_champions.config.best_champions_style.options.list"
            }
          }
        },
        {
          key: "best_champions_max",
          label: "Maximum champions",
          type: "number",
          defaultValue: 4,
          min: 1,
          max: 10,
          tooltip: "The podium always shows three.",
          i18nKey: {
            label: "plugins.league_of_legends.sections.best_champions.config.best_champions_max.label",
            tooltip: "plugins.league_of_legends.sections.best_champions.config.best_champions_max.tooltip"
          }
        },
        {
          key: "best_champions_sort",
          label: "Order by",
          type: "select",
          defaultValue: "winrate",
          options: [
            { value: "winrate", label: "Win rate" },
            { value: "games", label: "Games played" },
            { value: "kda", label: "KDA" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.best_champions.config.best_champions_sort.label",
            options: {
              "winrate": "plugins.league_of_legends.sections.best_champions.config.best_champions_sort.options.winrate",
              "games": "plugins.league_of_legends.sections.best_champions.config.best_champions_sort.options.games",
              "kda": "plugins.league_of_legends.sections.best_champions.config.best_champions_sort.options.kda"
            }
          }
        },
        {
          key: "best_champions_min_games",
          label: "Minimum games",
          type: "number",
          defaultValue: 2,
          min: 1,
          max: 20,
          description: "Champions with fewer games are left out, unless none has that many",
          i18nKey: {
            label: "plugins.league_of_legends.sections.best_champions.config.best_champions_min_games.label",
            description: "plugins.league_of_legends.sections.best_champions.config.best_champions_min_games.description"
          }
        },
        {
          key: "best_champions_queue",
          label: "Queue",
          type: "select",
          defaultValue: "ranked",
          description: "Which games count",
          options: [
            { value: "ranked", label: "Ranked" },
            { value: "solo", label: "Solo/Duo" },
            { value: "flex", label: "Flex" },
            { value: "normal", label: "Normal" },
            { value: "aram", label: "ARAM" },
            { value: "all", label: "All" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.best_champions.config.best_champions_queue.label",
            description: "plugins.league_of_legends.sections.best_champions.config.best_champions_queue.description",
            options: {
              "ranked": "plugins.league_of_legends.sections.best_champions.config.best_champions_queue.options.ranked",
              "solo": "plugins.league_of_legends.sections.best_champions.config.best_champions_queue.options.solo",
              "flex": "plugins.league_of_legends.sections.best_champions.config.best_champions_queue.options.flex",
              "normal": "plugins.league_of_legends.sections.best_champions.config.best_champions_queue.options.normal",
              "aram": "plugins.league_of_legends.sections.best_champions.config.best_champions_queue.options.aram",
              "all": "plugins.league_of_legends.sections.best_champions.config.best_champions_queue.options.all"
            }
          }
        },
        {
          key: "best_champions_matches",
          label: "Games",
          type: "select",
          defaultValue: "20",
          description: "How many of the latest games the numbers are counted over",
          options: [
            { value: "10", label: "Last 10" },
            { value: "20", label: "Last 20" },
            { value: "50", label: "Last 50" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.best_champions.config.best_champions_matches.label",
            description: "plugins.league_of_legends.sections.best_champions.config.best_champions_matches.description",
            options: {
              "10": "plugins.league_of_legends.sections.best_champions.config.best_champions_matches.options.10",
              "20": "plugins.league_of_legends.sections.best_champions.config.best_champions_matches.options.20",
              "50": "plugins.league_of_legends.sections.best_champions.config.best_champions_matches.options.50"
            }
          }
        }
        ]
      },
      {
        id: "last_match",
        name: "Last Match",
        description: "Your latest game: result, KDA, champion and items",
        i18nKey: {
          name: "plugins.league_of_legends.sections.last_match.name",
          description: "plugins.league_of_legends.sections.last_match.description"
        },
        configOptions: [
        {
          key: "last_match_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.league_of_legends.sections.last_match.config.last_match_hide_title.label"
          }
        },
        {
          key: "last_match_title",
          label: "Title",
          type: "string",
          defaultValue: "Last Match",
          i18nKey: {
            label: "plugins.league_of_legends.sections.last_match.config.last_match_title.label",
            defaultValue: "plugins.league_of_legends.sections.last_match.config.last_match_title.defaultValue"
          }
        },
        {
          key: "last_match_style",
          label: "Style",
          type: "select",
          defaultValue: "banner",
          tooltip: "Has no effect in the terminal style.",
          options: [
            { value: "banner", label: "Banner" },
            { value: "compact", label: "Compact" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.last_match.config.last_match_style.label",
            tooltip: "plugins.league_of_legends.sections.last_match.config.last_match_style.tooltip",
            options: {
              "banner": "plugins.league_of_legends.sections.last_match.config.last_match_style.options.banner",
              "compact": "plugins.league_of_legends.sections.last_match.config.last_match_style.options.compact"
            }
          }
        },
        {
          key: "last_match_queue",
          label: "Queue",
          type: "select",
          defaultValue: "ranked",
          description: "Which games count as the last one",
          options: [
            { value: "ranked", label: "Ranked" },
            { value: "solo", label: "Solo/Duo" },
            { value: "flex", label: "Flex" },
            { value: "normal", label: "Normal" },
            { value: "aram", label: "ARAM" },
            { value: "all", label: "All" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.last_match.config.last_match_queue.label",
            description: "plugins.league_of_legends.sections.last_match.config.last_match_queue.description",
            options: {
              "ranked": "plugins.league_of_legends.sections.last_match.config.last_match_queue.options.ranked",
              "solo": "plugins.league_of_legends.sections.last_match.config.last_match_queue.options.solo",
              "flex": "plugins.league_of_legends.sections.last_match.config.last_match_queue.options.flex",
              "normal": "plugins.league_of_legends.sections.last_match.config.last_match_queue.options.normal",
              "aram": "plugins.league_of_legends.sections.last_match.config.last_match_queue.options.aram",
              "all": "plugins.league_of_legends.sections.last_match.config.last_match_queue.options.all"
            }
          }
        }
        ]
      },
      {
        id: "match_history",
        name: "Recent Matches",
        description: "Your latest games, as rows or icons",
        i18nKey: {
          name: "plugins.league_of_legends.sections.match_history.name",
          description: "plugins.league_of_legends.sections.match_history.description"
        },
        configOptions: [
        {
          key: "match_history_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.league_of_legends.sections.match_history.config.match_history_hide_title.label"
          }
        },
        {
          key: "match_history_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Matches",
          i18nKey: {
            label: "plugins.league_of_legends.sections.match_history.config.match_history_title.label",
            defaultValue: "plugins.league_of_legends.sections.match_history.config.match_history_title.defaultValue"
          }
        },
        {
          key: "match_history_style",
          label: "Style",
          type: "select",
          defaultValue: "list",
          tooltip: "Has no effect in the terminal style.",
          options: [
            { value: "list", label: "List" },
            { value: "icons", label: "Icons" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.match_history.config.match_history_style.label",
            tooltip: "plugins.league_of_legends.sections.match_history.config.match_history_style.tooltip",
            options: {
              "list": "plugins.league_of_legends.sections.match_history.config.match_history_style.options.list",
              "icons": "plugins.league_of_legends.sections.match_history.config.match_history_style.options.icons"
            }
          }
        },
        {
          key: "match_history_max",
          label: "Maximum games",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          i18nKey: {
            label: "plugins.league_of_legends.sections.match_history.config.match_history_max.label"
          }
        },
        {
          key: "match_history_queue",
          label: "Queue",
          type: "select",
          defaultValue: "ranked",
          description: "Which games count",
          options: [
            { value: "ranked", label: "Ranked" },
            { value: "solo", label: "Solo/Duo" },
            { value: "flex", label: "Flex" },
            { value: "normal", label: "Normal" },
            { value: "aram", label: "ARAM" },
            { value: "all", label: "All" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.match_history.config.match_history_queue.label",
            description: "plugins.league_of_legends.sections.match_history.config.match_history_queue.description",
            options: {
              "ranked": "plugins.league_of_legends.sections.match_history.config.match_history_queue.options.ranked",
              "solo": "plugins.league_of_legends.sections.match_history.config.match_history_queue.options.solo",
              "flex": "plugins.league_of_legends.sections.match_history.config.match_history_queue.options.flex",
              "normal": "plugins.league_of_legends.sections.match_history.config.match_history_queue.options.normal",
              "aram": "plugins.league_of_legends.sections.match_history.config.match_history_queue.options.aram",
              "all": "plugins.league_of_legends.sections.match_history.config.match_history_queue.options.all"
            }
          }
        }
        ]
      },
      {
        id: "stats",
        name: "Averages",
        description: "Win rate, KDA, CS, kill participation, vision and damage",
        i18nKey: {
          name: "plugins.league_of_legends.sections.stats.name",
          description: "plugins.league_of_legends.sections.stats.description"
        },
        configOptions: [
        {
          key: "stats_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.league_of_legends.sections.stats.config.stats_hide_title.label"
          }
        },
        {
          key: "stats_title",
          label: "Title",
          type: "string",
          defaultValue: "Averages",
          i18nKey: {
            label: "plugins.league_of_legends.sections.stats.config.stats_title.label",
            defaultValue: "plugins.league_of_legends.sections.stats.config.stats_title.defaultValue"
          }
        },
        {
          key: "stats_queue",
          label: "Queue",
          type: "select",
          defaultValue: "ranked",
          description: "Which games count",
          options: [
            { value: "ranked", label: "Ranked" },
            { value: "solo", label: "Solo/Duo" },
            { value: "flex", label: "Flex" },
            { value: "normal", label: "Normal" },
            { value: "aram", label: "ARAM" },
            { value: "all", label: "All" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.stats.config.stats_queue.label",
            description: "plugins.league_of_legends.sections.stats.config.stats_queue.description",
            options: {
              "ranked": "plugins.league_of_legends.sections.stats.config.stats_queue.options.ranked",
              "solo": "plugins.league_of_legends.sections.stats.config.stats_queue.options.solo",
              "flex": "plugins.league_of_legends.sections.stats.config.stats_queue.options.flex",
              "normal": "plugins.league_of_legends.sections.stats.config.stats_queue.options.normal",
              "aram": "plugins.league_of_legends.sections.stats.config.stats_queue.options.aram",
              "all": "plugins.league_of_legends.sections.stats.config.stats_queue.options.all"
            }
          }
        },
        {
          key: "stats_matches",
          label: "Games",
          type: "select",
          defaultValue: "20",
          description: "How many of the latest games the numbers are counted over",
          options: [
            { value: "10", label: "Last 10" },
            { value: "20", label: "Last 20" },
            { value: "50", label: "Last 50" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.stats.config.stats_matches.label",
            description: "plugins.league_of_legends.sections.stats.config.stats_matches.description",
            options: {
              "10": "plugins.league_of_legends.sections.stats.config.stats_matches.options.10",
              "20": "plugins.league_of_legends.sections.stats.config.stats_matches.options.20",
              "50": "plugins.league_of_legends.sections.stats.config.stats_matches.options.50"
            }
          }
        }
        ]
      },
      {
        id: "roles",
        name: "Roles",
        description: "The lanes you play and how you do on each",
        i18nKey: {
          name: "plugins.league_of_legends.sections.roles.name",
          description: "plugins.league_of_legends.sections.roles.description"
        },
        configOptions: [
        {
          key: "roles_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.league_of_legends.sections.roles.config.roles_hide_title.label"
          }
        },
        {
          key: "roles_title",
          label: "Title",
          type: "string",
          defaultValue: "Roles",
          i18nKey: {
            label: "plugins.league_of_legends.sections.roles.config.roles_title.label",
            defaultValue: "plugins.league_of_legends.sections.roles.config.roles_title.defaultValue"
          }
        },
        {
          key: "roles_queue",
          label: "Queue",
          type: "select",
          defaultValue: "ranked",
          description: "Which games count",
          options: [
            { value: "ranked", label: "Ranked" },
            { value: "solo", label: "Solo/Duo" },
            { value: "flex", label: "Flex" },
            { value: "normal", label: "Normal" },
            { value: "aram", label: "ARAM" },
            { value: "all", label: "All" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.roles.config.roles_queue.label",
            description: "plugins.league_of_legends.sections.roles.config.roles_queue.description",
            options: {
              "ranked": "plugins.league_of_legends.sections.roles.config.roles_queue.options.ranked",
              "solo": "plugins.league_of_legends.sections.roles.config.roles_queue.options.solo",
              "flex": "plugins.league_of_legends.sections.roles.config.roles_queue.options.flex",
              "normal": "plugins.league_of_legends.sections.roles.config.roles_queue.options.normal",
              "aram": "plugins.league_of_legends.sections.roles.config.roles_queue.options.aram",
              "all": "plugins.league_of_legends.sections.roles.config.roles_queue.options.all"
            }
          }
        },
        {
          key: "roles_matches",
          label: "Games",
          type: "select",
          defaultValue: "20",
          description: "How many of the latest games the numbers are counted over",
          options: [
            { value: "10", label: "Last 10" },
            { value: "20", label: "Last 20" },
            { value: "50", label: "Last 50" }
          ],
          i18nKey: {
            label: "plugins.league_of_legends.sections.roles.config.roles_matches.label",
            description: "plugins.league_of_legends.sections.roles.config.roles_matches.description",
            options: {
              "10": "plugins.league_of_legends.sections.roles.config.roles_matches.options.10",
              "20": "plugins.league_of_legends.sections.roles.config.roles_matches.options.20",
              "50": "plugins.league_of_legends.sections.roles.config.roles_matches.options.50"
            }
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.league_of_legends.displayName",
      description: "plugins.league_of_legends.description"
    },
    exampleConfig: {},
  },

  leetcode: {
    name: "leetcode",
    displayName: "LeetCode",
    description: "Show your LeetCode problems solved, skills, languages and recent submissions",
    category: "coding",
    icon: "Code",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "solved",
        name: "Problems Solved",
        description: "Problems solved by difficulty, against how many LeetCode has",
        i18nKey: {
          name: "plugins.leetcode.sections.solved.name",
          description: "plugins.leetcode.sections.solved.description"
        },
        configOptions: [
        {
          key: "solved_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.leetcode.sections.solved.config.solved_hide_title.label"
          }
        },
        {
          key: "solved_title",
          label: "Title",
          type: "string",
          defaultValue: "LeetCode Problems Solved",
          i18nKey: {
            label: "plugins.leetcode.sections.solved.config.solved_title.label",
            defaultValue: "plugins.leetcode.sections.solved.config.solved_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "skills",
        name: "Skills",
        description: "Problems solved per topic tag, most solved first",
        i18nKey: {
          name: "plugins.leetcode.sections.skills.name",
          description: "plugins.leetcode.sections.skills.description"
        },
        configOptions: [
        {
          key: "skills_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.leetcode.sections.skills.config.skills_hide_title.label"
          }
        },
        {
          key: "skills_title",
          label: "Title",
          type: "string",
          defaultValue: "LeetCode Skills",
          i18nKey: {
            label: "plugins.leetcode.sections.skills.config.skills_title.label",
            defaultValue: "plugins.leetcode.sections.skills.config.skills_title.defaultValue"
          }
        },
        {
          key: "skills_max",
          label: "Maximum skills",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 30,
          step: 1,
          description: "Maximum 30 skills",
          i18nKey: {
            label: "plugins.leetcode.sections.skills.config.skills_max.label",
            description: "plugins.leetcode.sections.skills.config.skills_max.description"
          }
        },
        {
          key: "skills_ignored",
          label: "Ignored skills",
          type: "string",
          defaultValue: "",
          description: "Comma-separated tags to hide (e.g. 'Array, String')",
          tooltip: "Tags are matched without case. 'fundamental', 'intermediate' or 'advanced' hides every tag of that LeetCode level.",
          i18nKey: {
            label: "plugins.leetcode.sections.skills.config.skills_ignored.label",
            description: "plugins.leetcode.sections.skills.config.skills_ignored.description",
            tooltip: "plugins.leetcode.sections.skills.config.skills_ignored.tooltip"
          }
        }
        ]
      },
      {
        id: "languages",
        name: "Languages",
        description: "Problems solved per programming language",
        i18nKey: {
          name: "plugins.leetcode.sections.languages.name",
          description: "plugins.leetcode.sections.languages.description"
        },
        configOptions: [
        {
          key: "languages_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.leetcode.sections.languages.config.languages_hide_title.label"
          }
        },
        {
          key: "languages_title",
          label: "Title",
          type: "string",
          defaultValue: "LeetCode Languages",
          i18nKey: {
            label: "plugins.leetcode.sections.languages.config.languages_title.label",
            defaultValue: "plugins.leetcode.sections.languages.config.languages_title.defaultValue"
          }
        },
        {
          key: "languages_max",
          label: "Maximum languages",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 languages",
          i18nKey: {
            label: "plugins.leetcode.sections.languages.config.languages_max.label",
            description: "plugins.leetcode.sections.languages.config.languages_max.description"
          }
        }
        ]
      },
      {
        id: "recent",
        name: "Recent Submissions",
        description: "Your latest accepted submissions",
        i18nKey: {
          name: "plugins.leetcode.sections.recent.name",
          description: "plugins.leetcode.sections.recent.description"
        },
        configOptions: [
        {
          key: "recent_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.leetcode.sections.recent.config.recent_hide_title.label"
          }
        },
        {
          key: "recent_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Accepted Submissions",
          i18nKey: {
            label: "plugins.leetcode.sections.recent.config.recent_title.label",
            defaultValue: "plugins.leetcode.sections.recent.config.recent_title.defaultValue"
          }
        },
        {
          key: "recent_max",
          label: "Maximum submissions",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 submissions (LeetCode lists only the last 20)",
          i18nKey: {
            label: "plugins.leetcode.sections.recent.config.recent_max.label",
            description: "plugins.leetcode.sections.recent.config.recent_max.description"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.leetcode.displayName",
      description: "plugins.leetcode.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "example",
      "sections": [
        "solved",
        "skills"
      ]
    },
  },

  listenbrainz: {
    name: "listenbrainz",
    displayName: "ListenBrainz",
    description: "Show what you listen to, from ListenBrainz. Free, with no key to create",
    category: "music",
    icon: "Headphones",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "recent_tracks",
        name: "Recent Tracks",
        description: "The last tracks you listened to, and the one playing now",
        i18nKey: {
          name: "plugins.listenbrainz.sections.recent_tracks.name",
          description: "plugins.listenbrainz.sections.recent_tracks.description"
        },
        configOptions: [
        {
          key: "recent_tracks_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.listenbrainz.sections.recent_tracks.config.recent_tracks_hide_title.label"
          }
        },
        {
          key: "recent_tracks_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Music Tracks",
          i18nKey: {
            label: "plugins.listenbrainz.sections.recent_tracks.config.recent_tracks_title.label",
            defaultValue: "plugins.listenbrainz.sections.recent_tracks.config.recent_tracks_title.defaultValue"
          }
        },
        {
          key: "recent_tracks_max",
          label: "Maximum tracks",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 tracks",
          i18nKey: {
            label: "plugins.listenbrainz.sections.recent_tracks.config.recent_tracks_max.label",
            description: "plugins.listenbrainz.sections.recent_tracks.config.recent_tracks_max.description"
          }
        }
        ]
      },
      {
        id: "statistics",
        name: "Statistics",
        description: "Total listens, artists and loved tracks, and your most played track",
        i18nKey: {
          name: "plugins.listenbrainz.sections.statistics.name",
          description: "plugins.listenbrainz.sections.statistics.description"
        },
        configOptions: [
        {
          key: "statistics_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.listenbrainz.sections.statistics.config.statistics_hide_title.label"
          }
        },
        {
          key: "statistics_title",
          label: "Title",
          type: "string",
          defaultValue: "Music Statistics",
          i18nKey: {
            label: "plugins.listenbrainz.sections.statistics.config.statistics_title.label",
            defaultValue: "plugins.listenbrainz.sections.statistics.config.statistics_title.defaultValue"
          }
        },
        {
          key: "statistics_hide_featured_track",
          label: "Hide most played track",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.listenbrainz.sections.statistics.config.statistics_hide_featured_track.label"
          }
        }
        ]
      },
      {
        id: "top_artists",
        name: "Top Artists",
        description: "Your most played artists, each with the cover of the album you play most",
        i18nKey: {
          name: "plugins.listenbrainz.sections.top_artists.name",
          description: "plugins.listenbrainz.sections.top_artists.description"
        },
        configOptions: [
        {
          key: "top_artists_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_artists.config.top_artists_hide_title.label"
          }
        },
        {
          key: "top_artists_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Music Artists",
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_artists.config.top_artists_title.label",
            defaultValue: "plugins.listenbrainz.sections.top_artists.config.top_artists_title.defaultValue"
          }
        },
        {
          key: "top_artists_max",
          label: "Maximum artists",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 artists",
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_artists.config.top_artists_max.label",
            description: "plugins.listenbrainz.sections.top_artists.config.top_artists_max.description"
          }
        },
        {
          key: "top_artists_style",
          label: "Display style",
          type: "select",
          defaultValue: "default",
          tooltip: "Default shows the first one large and the others small, Grid shows them all the same size, and List shows one per line.",
          options: [
            { value: "default", label: "Default (first one large)" },
            { value: "grid", label: "Grid" },
            { value: "list", label: "List" }
          ],
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_artists.config.top_artists_style.label",
            tooltip: "plugins.listenbrainz.sections.top_artists.config.top_artists_style.tooltip",
            options: {
              "default": "plugins.listenbrainz.sections.top_artists.config.top_artists_style.options.default",
              "grid": "plugins.listenbrainz.sections.top_artists.config.top_artists_style.options.grid",
              "list": "plugins.listenbrainz.sections.top_artists.config.top_artists_style.options.list"
            }
          }
        },
        {
          key: "top_artists_period",
          label: "Period",
          type: "select",
          defaultValue: "all_time",
          tooltip: "ListenBrainz counts calendar periods. 'Previous' is the last one that ended: in March, the previous month is February and the previous year is January to December. 'This' is the one still running.",
          options: [
            { value: "all_time", label: "All time" },
            { value: "this_week", label: "This week" },
            { value: "this_month", label: "This month" },
            { value: "this_year", label: "This year" },
            { value: "week", label: "Previous week" },
            { value: "month", label: "Previous month" },
            { value: "quarter", label: "Previous quarter" },
            { value: "half_yearly", label: "Previous half-year" },
            { value: "year", label: "Previous year" }
          ],
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_artists.config.top_artists_period.label",
            tooltip: "plugins.listenbrainz.sections.top_artists.config.top_artists_period.tooltip",
            options: {
              "all_time": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.all_time",
              "this_week": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.this_week",
              "this_month": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.this_month",
              "this_year": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.this_year",
              "week": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.week",
              "month": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.month",
              "quarter": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.quarter",
              "half_yearly": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.half_yearly",
              "year": "plugins.listenbrainz.sections.top_artists.config.top_artists_period.options.year"
            }
          }
        }
        ]
      },
      {
        id: "top_albums",
        name: "Top Albums",
        description: "Your most played albums",
        i18nKey: {
          name: "plugins.listenbrainz.sections.top_albums.name",
          description: "plugins.listenbrainz.sections.top_albums.description"
        },
        configOptions: [
        {
          key: "top_albums_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_albums.config.top_albums_hide_title.label"
          }
        },
        {
          key: "top_albums_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Albums",
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_albums.config.top_albums_title.label",
            defaultValue: "plugins.listenbrainz.sections.top_albums.config.top_albums_title.defaultValue"
          }
        },
        {
          key: "top_albums_max",
          label: "Maximum albums",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 albums",
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_albums.config.top_albums_max.label",
            description: "plugins.listenbrainz.sections.top_albums.config.top_albums_max.description"
          }
        },
        {
          key: "top_albums_style",
          label: "Display style",
          type: "select",
          defaultValue: "default",
          tooltip: "Default shows the first one large and the others small, Grid shows them all the same size, and List shows one per line.",
          options: [
            { value: "default", label: "Default (first one large)" },
            { value: "grid", label: "Grid" },
            { value: "list", label: "List" }
          ],
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_albums.config.top_albums_style.label",
            tooltip: "plugins.listenbrainz.sections.top_albums.config.top_albums_style.tooltip",
            options: {
              "default": "plugins.listenbrainz.sections.top_albums.config.top_albums_style.options.default",
              "grid": "plugins.listenbrainz.sections.top_albums.config.top_albums_style.options.grid",
              "list": "plugins.listenbrainz.sections.top_albums.config.top_albums_style.options.list"
            }
          }
        },
        {
          key: "top_albums_period",
          label: "Period",
          type: "select",
          defaultValue: "all_time",
          tooltip: "ListenBrainz counts calendar periods. 'Previous' is the last one that ended: in March, the previous month is February and the previous year is January to December. 'This' is the one still running.",
          options: [
            { value: "all_time", label: "All time" },
            { value: "this_week", label: "This week" },
            { value: "this_month", label: "This month" },
            { value: "this_year", label: "This year" },
            { value: "week", label: "Previous week" },
            { value: "month", label: "Previous month" },
            { value: "quarter", label: "Previous quarter" },
            { value: "half_yearly", label: "Previous half-year" },
            { value: "year", label: "Previous year" }
          ],
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_albums.config.top_albums_period.label",
            tooltip: "plugins.listenbrainz.sections.top_albums.config.top_albums_period.tooltip",
            options: {
              "all_time": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.all_time",
              "this_week": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.this_week",
              "this_month": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.this_month",
              "this_year": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.this_year",
              "week": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.week",
              "month": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.month",
              "quarter": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.quarter",
              "half_yearly": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.half_yearly",
              "year": "plugins.listenbrainz.sections.top_albums.config.top_albums_period.options.year"
            }
          }
        }
        ]
      },
      {
        id: "top_tracks",
        name: "Top Tracks",
        description: "Your most played tracks",
        i18nKey: {
          name: "plugins.listenbrainz.sections.top_tracks.name",
          description: "plugins.listenbrainz.sections.top_tracks.description"
        },
        configOptions: [
        {
          key: "top_tracks_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_hide_title.label"
          }
        },
        {
          key: "top_tracks_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Music Tracks",
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_title.label",
            defaultValue: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_title.defaultValue"
          }
        },
        {
          key: "top_tracks_max",
          label: "Maximum tracks",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 tracks",
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_max.label",
            description: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_max.description"
          }
        },
        {
          key: "top_tracks_style",
          label: "Display style",
          type: "select",
          defaultValue: "default",
          tooltip: "Default shows the first one large and the others small, Grid shows them all the same size, and List shows one per line.",
          options: [
            { value: "default", label: "Default (first one large)" },
            { value: "grid", label: "Grid" },
            { value: "list", label: "List" }
          ],
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_style.label",
            tooltip: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_style.tooltip",
            options: {
              "default": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_style.options.default",
              "grid": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_style.options.grid",
              "list": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_style.options.list"
            }
          }
        },
        {
          key: "top_tracks_period",
          label: "Period",
          type: "select",
          defaultValue: "all_time",
          tooltip: "ListenBrainz counts calendar periods. 'Previous' is the last one that ended: in March, the previous month is February and the previous year is January to December. 'This' is the one still running.",
          options: [
            { value: "all_time", label: "All time" },
            { value: "this_week", label: "This week" },
            { value: "this_month", label: "This month" },
            { value: "this_year", label: "This year" },
            { value: "week", label: "Previous week" },
            { value: "month", label: "Previous month" },
            { value: "quarter", label: "Previous quarter" },
            { value: "half_yearly", label: "Previous half-year" },
            { value: "year", label: "Previous year" }
          ],
          i18nKey: {
            label: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.label",
            tooltip: "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.tooltip",
            options: {
              "all_time": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.all_time",
              "this_week": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.this_week",
              "this_month": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.this_month",
              "this_year": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.this_year",
              "week": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.week",
              "month": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.month",
              "quarter": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.quarter",
              "half_yearly": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.half_yearly",
              "year": "plugins.listenbrainz.sections.top_tracks.config.top_tracks_period.options.year"
            }
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.listenbrainz.displayName",
      description: "plugins.listenbrainz.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "example",
      "sections": [
        "recent_tracks",
        "top_artists"
      ]
    },
  },

  lyfta: {
    name: "lyfta",
    displayName: "Lyfta",
    description: "Show your workout statistics from Lyfta",
    category: "fitness",
    icon: "Dumbbell",
    requiredFields: [],
    essentialConfigKeys: ["apiKey"],
    essentialConfigKeysMetadata: [
        {
          key: "apiKey",
          label: "Lyfta API Key",
          type: "password",
          placeholder: "your-api-key",
          description: "API Key from Lyfta (generate at https://my.lyfta.app/community/api)",
          helpUrl: "https://my.lyfta.app/community/api",
          docKey: "lyfta.apiKey",
          i18nKey: {
            label: "plugins.lyfta.essentialConfig.apiKey.label",
            placeholder: "plugins.lyfta.essentialConfig.apiKey.placeholder",
            description: "plugins.lyfta.essentialConfig.apiKey.description"
          }
        }
    ],
    sections: [
      {
        id: "statistics",
        name: "Statistics",
        description: "General workout statistics",
        i18nKey: {
          name: "plugins.lyfta.sections.statistics.name",
          description: "plugins.lyfta.sections.statistics.description"
        },
        configOptions: [
        {
          key: "statistics_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lyfta.sections.statistics.config.statistics_hide_title.label"
          }
        },
        {
          key: "statistics_title",
          label: "Title",
          type: "string",
          defaultValue: "Statistics",
          i18nKey: {
            label: "plugins.lyfta.sections.statistics.config.statistics_title.label",
            defaultValue: "plugins.lyfta.sections.statistics.config.statistics_title.defaultValue"
          }
        },
        {
          key: "weight_unit",
          label: "Weight unit",
          type: "select",
          defaultValue: "kg",
          description: "Unit to display weight values",
          options: [
            { value: "kg", label: "Kilograms (kg)" },
            { value: "lbs", label: "Pounds (lbs)" }
          ],
          i18nKey: {
            label: "plugins.lyfta.sections.statistics.config.weight_unit.label",
            description: "plugins.lyfta.sections.statistics.config.weight_unit.description",
            options: {
              "kg": "plugins.lyfta.sections.statistics.config.weight_unit.options.kg",
              "lbs": "plugins.lyfta.sections.statistics.config.weight_unit.options.lbs"
            }
          }
        }
        ]
      },
      {
        id: "recent_workouts",
        name: "Recent Workouts",
        description: "Recently performed workouts",
        i18nKey: {
          name: "plugins.lyfta.sections.recent_workouts.name",
          description: "plugins.lyfta.sections.recent_workouts.description"
        },
        configOptions: [
        {
          key: "recent_workouts_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lyfta.sections.recent_workouts.config.recent_workouts_hide_title.label"
          }
        },
        {
          key: "recent_workouts_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Workouts",
          i18nKey: {
            label: "plugins.lyfta.sections.recent_workouts.config.recent_workouts_title.label",
            defaultValue: "plugins.lyfta.sections.recent_workouts.config.recent_workouts_title.defaultValue"
          }
        },
        {
          key: "workouts_max",
          label: "Maximum workouts",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 workouts",
          tooltip: "Maximum number of recent workouts to display. Workouts are ordered by most recent.",
          i18nKey: {
            label: "plugins.lyfta.sections.recent_workouts.config.workouts_max.label",
            description: "plugins.lyfta.sections.recent_workouts.config.workouts_max.description",
            tooltip: "plugins.lyfta.sections.recent_workouts.config.workouts_max.tooltip"
          }
        }
        ]
      },
      {
        id: "exercises",
        name: "Exercises",
        description: "Most performed exercises",
        i18nKey: {
          name: "plugins.lyfta.sections.exercises.name",
          description: "plugins.lyfta.sections.exercises.description"
        },
        configOptions: [
        {
          key: "exercises_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lyfta.sections.exercises.config.exercises_hide_title.label"
          }
        },
        {
          key: "exercises_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Exercises",
          i18nKey: {
            label: "plugins.lyfta.sections.exercises.config.exercises_title.label",
            defaultValue: "plugins.lyfta.sections.exercises.config.exercises_title.defaultValue"
          }
        },
        {
          key: "exercises_max",
          label: "Maximum exercises",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 exercises",
          tooltip: "Maximum number of exercises to display. Exercises are ordered by total volume (highest volume first).",
          i18nKey: {
            label: "plugins.lyfta.sections.exercises.config.exercises_max.label",
            description: "plugins.lyfta.sections.exercises.config.exercises_max.description",
            tooltip: "plugins.lyfta.sections.exercises.config.exercises_max.tooltip"
          }
        },
        {
          key: "exercises_show_1rm",
          label: "Show estimated 1RM",
          type: "boolean",
          defaultValue: true,
          description: "Display estimated one-rep max for each exercise",
          i18nKey: {
            label: "plugins.lyfta.sections.exercises.config.exercises_show_1rm.label",
            description: "plugins.lyfta.sections.exercises.config.exercises_show_1rm.description"
          }
        },
        {
          key: "exercises_hide_images",
          label: "Hide exercise images",
          type: "boolean",
          defaultValue: false,
          description: "Hide exercise images in the exercises list",
          i18nKey: {
            label: "plugins.lyfta.sections.exercises.config.exercises_hide_images.label",
            description: "plugins.lyfta.sections.exercises.config.exercises_hide_images.description"
          }
        }
        ]
      },
      {
        id: "overview",
        name: "Overview",
        description: "General workout summary for a period",
        i18nKey: {
          name: "plugins.lyfta.sections.overview.name",
          description: "plugins.lyfta.sections.overview.description"
        },
        configOptions: [
        {
          key: "overview_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lyfta.sections.overview.config.overview_hide_title.label"
          }
        },
        {
          key: "overview_title",
          label: "Title",
          type: "string",
          defaultValue: "Overview",
          i18nKey: {
            label: "plugins.lyfta.sections.overview.config.overview_title.label",
            defaultValue: "plugins.lyfta.sections.overview.config.overview_title.defaultValue"
          }
        },
        {
          key: "overview_period_days",
          label: "Period (days)",
          type: "number",
          defaultValue: 30,
          min: 7,
          max: 365,
          step: 1,
          description: "Number of days to include in overview",
          i18nKey: {
            label: "plugins.lyfta.sections.overview.config.overview_period_days.label",
            description: "plugins.lyfta.sections.overview.config.overview_period_days.description"
          }
        },
        {
          key: "overview_show_volume",
          label: "Show total volume",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.lyfta.sections.overview.config.overview_show_volume.label"
          }
        },
        {
          key: "overview_show_duration",
          label: "Show total duration",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.lyfta.sections.overview.config.overview_show_duration.label"
          }
        },
        {
          key: "overview_show_weekly_avg",
          label: "Show weekly average",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.lyfta.sections.overview.config.overview_show_weekly_avg.label"
          }
        }
        ]
      },
      {
        id: "last_workout",
        name: "Last Workout",
        description: "Detailed view of the most recent workout",
        i18nKey: {
          name: "plugins.lyfta.sections.last_workout.name",
          description: "plugins.lyfta.sections.last_workout.description"
        },
        configOptions: [
        {
          key: "last_workout_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.lyfta.sections.last_workout.config.last_workout_hide_title.label"
          }
        },
        {
          key: "last_workout_title",
          label: "Title",
          type: "string",
          defaultValue: "Last Workout",
          i18nKey: {
            label: "plugins.lyfta.sections.last_workout.config.last_workout_title.label",
            defaultValue: "plugins.lyfta.sections.last_workout.config.last_workout_title.defaultValue"
          }
        },
        {
          key: "last_workout_show_body_weight",
          label: "Show body weight",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.lyfta.sections.last_workout.config.last_workout_show_body_weight.label"
          }
        },
        {
          key: "last_workout_max_exercises",
          label: "Maximum exercises",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 10,
          step: 1,
          description: "Maximum exercises to display",
          i18nKey: {
            label: "plugins.lyfta.sections.last_workout.config.last_workout_max_exercises.label",
            description: "plugins.lyfta.sections.last_workout.config.last_workout_max_exercises.description"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.lyfta.displayName",
      description: "plugins.lyfta.description"
    },
    exampleConfig: {
      "enabled": true,
      "sections": [
        "overview",
        "last_workout",
        "exercises",
        "recent_workouts"
      ]
    },
  },

  myanimelist: {
    name: "myanimelist",
    displayName: "MyAnimeList",
    description: "Display your anime and manga statistics from MyAnimeList",
    category: "anime",
    icon: "BookOpen",
    requiredFields: ["username"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "statistics",
        name: "Statistics",
        description: "General anime and manga statistics",
        i18nKey: {
          name: "plugins.myanimelist.sections.statistics.name",
          description: "plugins.myanimelist.sections.statistics.description"
        },
        configOptions: [
        {
          key: "statistics_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.statistics.config.statistics_hide_title.label"
          }
        },
        {
          key: "statistics_anime_title",
          label: "Anime title",
          type: "string",
          defaultValue: "Anime Statistics",
          i18nKey: {
            label: "plugins.myanimelist.sections.statistics.config.statistics_anime_title.label",
            defaultValue: "plugins.myanimelist.sections.statistics.config.statistics_anime_title.defaultValue"
          }
        },
        {
          key: "statistics_manga_title",
          label: "Manga title",
          type: "string",
          defaultValue: "Manga Statistics",
          i18nKey: {
            label: "plugins.myanimelist.sections.statistics.config.statistics_manga_title.label",
            defaultValue: "plugins.myanimelist.sections.statistics.config.statistics_manga_title.defaultValue"
          }
        },
        {
          key: "statistics_media",
          label: "Media type",
          type: "select",
          defaultValue: "both",
          options: [
            { value: "both", label: "Both" },
            { value: "anime", label: "Anime only" },
            { value: "manga", label: "Manga only" }
          ],
          i18nKey: {
            label: "plugins.myanimelist.sections.statistics.config.statistics_media.label",
            options: {
              "both": "plugins.myanimelist.sections.statistics.config.statistics_media.options.both",
              "anime": "plugins.myanimelist.sections.statistics.config.statistics_media.options.anime",
              "manga": "plugins.myanimelist.sections.statistics.config.statistics_media.options.manga"
            }
          }
        }
        ]
      },
      {
        id: "last_activity",
        name: "Last Activity",
        description: "Latest anime and manga updates",
        i18nKey: {
          name: "plugins.myanimelist.sections.last_activity.name",
          description: "plugins.myanimelist.sections.last_activity.description"
        },
        configOptions: [
        {
          key: "last_activity_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.last_activity.config.last_activity_hide_title.label"
          }
        },
        {
          key: "last_activity_title",
          label: "Title",
          type: "string",
          defaultValue: "Last Activity",
          i18nKey: {
            label: "plugins.myanimelist.sections.last_activity.config.last_activity_title.label",
            defaultValue: "plugins.myanimelist.sections.last_activity.config.last_activity_title.defaultValue"
          }
        },
        {
          key: "last_activity_list_style",
          label: "List style",
          type: "select",
          defaultValue: "full",
          description: "Choose the list display style",
          options: [
            { value: "full", label: "Full (Cover and progress bar)" },
            { value: "compact", label: "Compact (One short row each)" }
          ],
          i18nKey: {
            label: "plugins.myanimelist.sections.last_activity.config.last_activity_list_style.label",
            description: "plugins.myanimelist.sections.last_activity.config.last_activity_list_style.description",
            options: {
              "full": "plugins.myanimelist.sections.last_activity.config.last_activity_list_style.options.full",
              "compact": "plugins.myanimelist.sections.last_activity.config.last_activity_list_style.options.compact"
            }
          }
        },
        {
          key: "last_activity_max",
          label: "Max items",
          type: "number",
          defaultValue: 6,
          min: 1,
          max: 6,
          description: "Maximum number of activity items to display",
          i18nKey: {
            label: "plugins.myanimelist.sections.last_activity.config.last_activity_max.label",
            description: "plugins.myanimelist.sections.last_activity.config.last_activity_max.description"
          }
        },
        {
          key: "last_activity_hide_anime",
          label: "Hide anime",
          type: "boolean",
          defaultValue: false,
          description: "Hide anime updates from last activity",
          i18nKey: {
            label: "plugins.myanimelist.sections.last_activity.config.last_activity_hide_anime.label",
            description: "plugins.myanimelist.sections.last_activity.config.last_activity_hide_anime.description"
          }
        },
        {
          key: "last_activity_hide_manga",
          label: "Hide manga",
          type: "boolean",
          defaultValue: false,
          description: "Hide manga updates from last activity",
          i18nKey: {
            label: "plugins.myanimelist.sections.last_activity.config.last_activity_hide_manga.label",
            description: "plugins.myanimelist.sections.last_activity.config.last_activity_hide_manga.description"
          }
        }
        ]
      },
      {
        id: "statistics_simple",
        name: "Statistics Simple",
        description: "Simplified statistics",
        i18nKey: {
          name: "plugins.myanimelist.sections.statistics_simple.name",
          description: "plugins.myanimelist.sections.statistics_simple.description"
        },
        configOptions: [
        {
          key: "statistics_simple_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.statistics_simple.config.statistics_simple_hide_title.label"
          }
        },
        {
          key: "statistics_simple_title",
          label: "Title",
          type: "string",
          defaultValue: "Statistics",
          i18nKey: {
            label: "plugins.myanimelist.sections.statistics_simple.config.statistics_simple_title.label",
            defaultValue: "plugins.myanimelist.sections.statistics_simple.config.statistics_simple_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "anime_bar",
        name: "Anime Bar",
        description: "Horizontal bar chart for anime statistics",
        i18nKey: {
          name: "plugins.myanimelist.sections.anime_bar.name",
          description: "plugins.myanimelist.sections.anime_bar.description"
        },
        configOptions: [
        {
          key: "anime_bar_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.anime_bar.config.anime_bar_hide_title.label"
          }
        },
        {
          key: "anime_bar_title",
          label: "Title",
          type: "string",
          defaultValue: "Anime Statistics",
          i18nKey: {
            label: "plugins.myanimelist.sections.anime_bar.config.anime_bar_title.label",
            defaultValue: "plugins.myanimelist.sections.anime_bar.config.anime_bar_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "manga_bar",
        name: "Manga Bar",
        description: "Horizontal bar chart for manga statistics",
        i18nKey: {
          name: "plugins.myanimelist.sections.manga_bar.name",
          description: "plugins.myanimelist.sections.manga_bar.description"
        },
        configOptions: [
        {
          key: "manga_bar_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.manga_bar.config.manga_bar_hide_title.label"
          }
        },
        {
          key: "manga_bar_title",
          label: "Title",
          type: "string",
          defaultValue: "Manga Statistics",
          i18nKey: {
            label: "plugins.myanimelist.sections.manga_bar.config.manga_bar_title.label",
            defaultValue: "plugins.myanimelist.sections.manga_bar.config.manga_bar_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "anime_favorites",
        name: "Anime Favorites",
        description: "Anime favorites with different list styles",
        i18nKey: {
          name: "plugins.myanimelist.sections.anime_favorites.name",
          description: "plugins.myanimelist.sections.anime_favorites.description"
        },
        configOptions: [
        {
          key: "anime_favorites_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_hide_title.label"
          }
        },
        {
          key: "anime_favorites_title",
          label: "Title",
          type: "string",
          defaultValue: "Favorite Anime",
          i18nKey: {
            label: "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_title.label",
            defaultValue: "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_title.defaultValue"
          }
        },
        {
          key: "anime_favorites_list_style",
          label: "List style",
          type: "select",
          defaultValue: "detailed",
          description: "Choose the list display style",
          options: [
            { value: "simple", label: "Simple (Image grid)" },
            { value: "compact", label: "Compact (Compact list)" },
            { value: "detailed", label: "Detailed (Full list with summary)" },
            { value: "minimal", label: "Minimal (List without summary)" }
          ],
          i18nKey: {
            label: "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_list_style.label",
            description: "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_list_style.description",
            options: {
              "simple": "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_list_style.options.simple",
              "compact": "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_list_style.options.compact",
              "detailed": "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_list_style.options.detailed",
              "minimal": "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_list_style.options.minimal"
            }
          }
        },
        {
          key: "anime_favorites_max",
          label: "Max items",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          description: "Maximum number of anime favorites to display",
          i18nKey: {
            label: "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_max.label",
            description: "plugins.myanimelist.sections.anime_favorites.config.anime_favorites_max.description"
          }
        },
        {
          key: "favorites_hide_overlay",
          label: "Hide overlay (Simple style only)",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.anime_favorites.config.favorites_hide_overlay.label"
          }
        }
        ]
      },
      {
        id: "manga_favorites",
        name: "Manga Favorites",
        description: "Manga favorites with different list styles",
        i18nKey: {
          name: "plugins.myanimelist.sections.manga_favorites.name",
          description: "plugins.myanimelist.sections.manga_favorites.description"
        },
        configOptions: [
        {
          key: "manga_favorites_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_hide_title.label"
          }
        },
        {
          key: "manga_favorites_title",
          label: "Title",
          type: "string",
          defaultValue: "Favorite Manga",
          i18nKey: {
            label: "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_title.label",
            defaultValue: "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_title.defaultValue"
          }
        },
        {
          key: "manga_favorites_list_style",
          label: "List style",
          type: "select",
          defaultValue: "detailed",
          description: "Choose the list display style",
          options: [
            { value: "simple", label: "Simple (Image grid)" },
            { value: "compact", label: "Compact (Compact list)" },
            { value: "detailed", label: "Detailed (Full list with summary)" },
            { value: "minimal", label: "Minimal (List without summary)" }
          ],
          i18nKey: {
            label: "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_list_style.label",
            description: "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_list_style.description",
            options: {
              "simple": "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_list_style.options.simple",
              "compact": "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_list_style.options.compact",
              "detailed": "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_list_style.options.detailed",
              "minimal": "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_list_style.options.minimal"
            }
          }
        },
        {
          key: "manga_favorites_max",
          label: "Max items",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          description: "Maximum number of manga favorites to display",
          i18nKey: {
            label: "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_max.label",
            description: "plugins.myanimelist.sections.manga_favorites.config.manga_favorites_max.description"
          }
        },
        {
          key: "favorites_hide_overlay",
          label: "Hide overlay (Simple style only)",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.manga_favorites.config.favorites_hide_overlay.label"
          }
        }
        ]
      },
      {
        id: "character_favorites",
        name: "Character Favorites",
        description: "Character favorites with different list styles",
        i18nKey: {
          name: "plugins.myanimelist.sections.character_favorites.name",
          description: "plugins.myanimelist.sections.character_favorites.description"
        },
        configOptions: [
        {
          key: "character_favorites_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.character_favorites.config.character_favorites_hide_title.label"
          }
        },
        {
          key: "character_favorites_title",
          label: "Title",
          type: "string",
          defaultValue: "Favorite Characters",
          i18nKey: {
            label: "plugins.myanimelist.sections.character_favorites.config.character_favorites_title.label",
            defaultValue: "plugins.myanimelist.sections.character_favorites.config.character_favorites_title.defaultValue"
          }
        },
        {
          key: "character_favorites_list_style",
          label: "List style",
          type: "select",
          defaultValue: "simple",
          description: "Choose the list display style",
          options: [
            { value: "simple", label: "Simple (Image grid)" },
            { value: "portraits", label: "Portraits (Name under the picture)" },
            { value: "compact", label: "Compact (Compact list)" }
          ],
          i18nKey: {
            label: "plugins.myanimelist.sections.character_favorites.config.character_favorites_list_style.label",
            description: "plugins.myanimelist.sections.character_favorites.config.character_favorites_list_style.description",
            options: {
              "simple": "plugins.myanimelist.sections.character_favorites.config.character_favorites_list_style.options.simple",
              "portraits": "plugins.myanimelist.sections.character_favorites.config.character_favorites_list_style.options.portraits",
              "compact": "plugins.myanimelist.sections.character_favorites.config.character_favorites_list_style.options.compact"
            }
          }
        },
        {
          key: "character_favorites_max",
          label: "Max items",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          description: "Maximum number of character favorites to display",
          i18nKey: {
            label: "plugins.myanimelist.sections.character_favorites.config.character_favorites_max.label",
            description: "plugins.myanimelist.sections.character_favorites.config.character_favorites_max.description"
          }
        },
        {
          key: "favorites_hide_overlay",
          label: "Hide overlay (Simple style only)",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.character_favorites.config.favorites_hide_overlay.label"
          }
        }
        ]
      },
      {
        id: "people_favorites",
        name: "People Favorites",
        description: "People favorites (authors, directors, etc) with different list styles",
        i18nKey: {
          name: "plugins.myanimelist.sections.people_favorites.name",
          description: "plugins.myanimelist.sections.people_favorites.description"
        },
        configOptions: [
        {
          key: "people_favorites_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.people_favorites.config.people_favorites_hide_title.label"
          }
        },
        {
          key: "people_favorites_title",
          label: "Title",
          type: "string",
          defaultValue: "Favorite People",
          i18nKey: {
            label: "plugins.myanimelist.sections.people_favorites.config.people_favorites_title.label",
            defaultValue: "plugins.myanimelist.sections.people_favorites.config.people_favorites_title.defaultValue"
          }
        },
        {
          key: "people_favorites_list_style",
          label: "List style",
          type: "select",
          defaultValue: "simple",
          description: "Choose the list display style",
          options: [
            { value: "simple", label: "Simple (Image grid)" },
            { value: "portraits", label: "Portraits (Name under the picture)" },
            { value: "compact", label: "Compact (Compact list)" }
          ],
          i18nKey: {
            label: "plugins.myanimelist.sections.people_favorites.config.people_favorites_list_style.label",
            description: "plugins.myanimelist.sections.people_favorites.config.people_favorites_list_style.description",
            options: {
              "simple": "plugins.myanimelist.sections.people_favorites.config.people_favorites_list_style.options.simple",
              "portraits": "plugins.myanimelist.sections.people_favorites.config.people_favorites_list_style.options.portraits",
              "compact": "plugins.myanimelist.sections.people_favorites.config.people_favorites_list_style.options.compact"
            }
          }
        },
        {
          key: "people_favorites_max",
          label: "Max items",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          description: "Maximum number of people favorites to display",
          i18nKey: {
            label: "plugins.myanimelist.sections.people_favorites.config.people_favorites_max.label",
            description: "plugins.myanimelist.sections.people_favorites.config.people_favorites_max.description"
          }
        },
        {
          key: "favorites_hide_overlay",
          label: "Hide overlay (Simple style only)",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.myanimelist.sections.people_favorites.config.favorites_hide_overlay.label"
          }
        }
        ]
      },
      {
        id: "custom",
        name: "Custom",
        description: "Your own drawing, filled with your data on every update",
        i18nKey: {
          name: "plugins.myanimelist.sections.custom.name",
          description: "plugins.myanimelist.sections.custom.description"
        },
        configOptions: [
        {
          key: "custom_design",
          label: "Drawing",
          type: "select",
          defaultValue: "clothesline",
          options: [
            { value: "clothesline", label: "Clothesline" },
            { value: "train", label: "Night train" },
            { value: "own", label: "My own drawing" }
          ],
          i18nKey: {
            label: "plugins.myanimelist.sections.custom.config.custom_design.label",
            options: {
              "clothesline": "plugins.myanimelist.sections.custom.config.custom_design.options.clothesline",
              "train": "plugins.myanimelist.sections.custom.config.custom_design.options.train",
              "own": "plugins.myanimelist.sections.custom.config.custom_design.options.own"
            }
          }
        },
        {
          key: "custom_svg",
          label: "Your drawing",
          type: "drawing",
          description: "An SVG where the names of your data, in double braces, become your numbers.",
          i18nKey: {
            label: "plugins.myanimelist.sections.custom.config.custom_svg.label",
            description: "plugins.myanimelist.sections.custom.config.custom_svg.description"
          }
        },
        {
          key: "custom_svg_narrow",
          label: "Your drawing for phones",
          type: "drawing",
          description: "Shown in a README on a narrow screen",
          i18nKey: {
            label: "plugins.myanimelist.sections.custom.config.custom_svg_narrow.label",
            description: "plugins.myanimelist.sections.custom.config.custom_svg_narrow.description"
          }
        },
        {
          key: "custom_fields",
          label: "Settings of the drawing",
          type: "drawing-fields",
          i18nKey: {
            label: "plugins.myanimelist.sections.custom.config.custom_fields.label"
          }
        }
        ]
      }
    ],
    globalConfigOptions: [
        {
          key: "favorites_max",
          label: "Max favorites",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          description: "Maximum number of favorites to display (applies to all favorite sections)"
        }
    ],
    i18nKey: {
      displayName: "plugins.myanimelist.displayName",
      description: "plugins.myanimelist.description"
    },
    exampleConfig: {
      "enabled": true,
      "username": "example",
      "sections": [
        "statistics",
        "last_activity"
      ]
    },
  },

  stackoverflow: {
    name: "stackoverflow",
    displayName: "Stack Overflow",
    description: "Show your Stack Overflow reputation and activity statistics",
    category: "coding",
    icon: "MessageSquareQuestion",
    requiredFields: ["userId"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "reputation",
        name: "Reputation",
        description: "Display your current reputation and reputation change",
        i18nKey: {
          name: "plugins.stackoverflow.sections.reputation.name",
          description: "plugins.stackoverflow.sections.reputation.description"
        },
        configOptions: [
        {
          key: "reputation_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.stackoverflow.sections.reputation.config.reputation_hide_title.label"
          }
        },
        {
          key: "reputation_title",
          label: "Title",
          type: "string",
          defaultValue: "Reputation",
          i18nKey: {
            label: "plugins.stackoverflow.sections.reputation.config.reputation_title.label",
            defaultValue: "plugins.stackoverflow.sections.reputation.config.reputation_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "badges",
        name: "Badges",
        description: "Display your badge counts (gold, silver, bronze)",
        i18nKey: {
          name: "plugins.stackoverflow.sections.badges.name",
          description: "plugins.stackoverflow.sections.badges.description"
        },
        configOptions: [
        {
          key: "badges_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.stackoverflow.sections.badges.config.badges_hide_title.label"
          }
        },
        {
          key: "badges_title",
          label: "Title",
          type: "string",
          defaultValue: "Badges",
          i18nKey: {
            label: "plugins.stackoverflow.sections.badges.config.badges_title.label",
            defaultValue: "plugins.stackoverflow.sections.badges.config.badges_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "answers_questions",
        name: "Answers & Questions",
        description: "Display your total answers and questions count",
        i18nKey: {
          name: "plugins.stackoverflow.sections.answers_questions.name",
          description: "plugins.stackoverflow.sections.answers_questions.description"
        },
        configOptions: [
        {
          key: "answers_questions_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.stackoverflow.sections.answers_questions.config.answers_questions_hide_title.label"
          }
        },
        {
          key: "answers_questions_title",
          label: "Title",
          type: "string",
          defaultValue: "Answers & Questions",
          i18nKey: {
            label: "plugins.stackoverflow.sections.answers_questions.config.answers_questions_title.label",
            defaultValue: "plugins.stackoverflow.sections.answers_questions.config.answers_questions_title.defaultValue"
          }
        },
        {
          key: "answers_questions_hide_questions",
          label: "Hide questions count",
          type: "boolean",
          defaultValue: false,
          description: "Only show answers count",
          i18nKey: {
            label: "plugins.stackoverflow.sections.answers_questions.config.answers_questions_hide_questions.label",
            description: "plugins.stackoverflow.sections.answers_questions.config.answers_questions_hide_questions.description"
          }
        }
        ]
      },
      {
        id: "tags_expertise",
        name: "Tags Expertise",
        description: "Display your top tags by score",
        i18nKey: {
          name: "plugins.stackoverflow.sections.tags_expertise.name",
          description: "plugins.stackoverflow.sections.tags_expertise.description"
        },
        configOptions: [
        {
          key: "tags_expertise_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.stackoverflow.sections.tags_expertise.config.tags_expertise_hide_title.label"
          }
        },
        {
          key: "tags_expertise_title",
          label: "Title",
          type: "string",
          defaultValue: "Tags Expertise",
          i18nKey: {
            label: "plugins.stackoverflow.sections.tags_expertise.config.tags_expertise_title.label",
            defaultValue: "plugins.stackoverflow.sections.tags_expertise.config.tags_expertise_title.defaultValue"
          }
        },
        {
          key: "tags_expertise_max",
          label: "Maximum tags",
          type: "number",
          defaultValue: 10,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 tags",
          tooltip: "Maximum number of tags to display. Tags are ordered by score (highest score first).",
          i18nKey: {
            label: "plugins.stackoverflow.sections.tags_expertise.config.tags_expertise_max.label",
            description: "plugins.stackoverflow.sections.tags_expertise.config.tags_expertise_max.description",
            tooltip: "plugins.stackoverflow.sections.tags_expertise.config.tags_expertise_max.tooltip"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.stackoverflow.displayName",
      description: "plugins.stackoverflow.description"
    },
    exampleConfig: {
      "enabled": true,
      "userId": "123456",
      "sections": [
        "reputation",
        "badges",
        "answers_questions"
      ]
    },
  },

  steam: {
    name: "steam",
    displayName: "Steam",
    description: "Show your Steam gaming statistics",
    category: "gaming",
    icon: "Gamepad2",
    requiredFields: [],
    essentialConfigKeys: ["steamId"],
    essentialConfigKeysMetadata: [
        {
          key: "steamId",
          label: "Steam profile",
          type: "text",
          placeholder: "steamcommunity.com/id/seu-perfil",
          description: "Paste your Steam profile URL (or the 17-digit SteamID64)",
          docKey: "steam.steamId",
          i18nKey: {
            label: "plugins.steam.essentialConfig.steamId.label",
            placeholder: "plugins.steam.essentialConfig.steamId.placeholder",
            description: "plugins.steam.essentialConfig.steamId.description"
          }
        }
    ],
    sections: [
      {
        id: "statistics",
        name: "Statistics",
        description: "General statistics from Steam",
        i18nKey: {
          name: "plugins.steam.sections.statistics.name",
          description: "plugins.steam.sections.statistics.description"
        },
        configOptions: [
        {
          key: "statistics_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.steam.sections.statistics.config.statistics_hide_title.label"
          }
        },
        {
          key: "statistics_title",
          label: "Title",
          type: "string",
          defaultValue: "Statistics",
          i18nKey: {
            label: "plugins.steam.sections.statistics.config.statistics_title.label",
            defaultValue: "plugins.steam.sections.statistics.config.statistics_title.defaultValue"
          }
        },
        {
          key: "statistics_show_featured",
          label: "Show featured game",
          type: "boolean",
          defaultValue: true,
          description: "Show the 'Destaque recente' card with the most played game in the last 2 weeks",
          i18nKey: {
            label: "plugins.steam.sections.statistics.config.statistics_show_featured.label",
            description: "plugins.steam.sections.statistics.config.statistics_show_featured.description"
          }
        }
        ]
      },
      {
        id: "recent_games",
        name: "Recent Games",
        description: "Games played in the last 2 weeks",
        i18nKey: {
          name: "plugins.steam.sections.recent_games.name",
          description: "plugins.steam.sections.recent_games.description"
        },
        configOptions: [
        {
          key: "recent_games_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.steam.sections.recent_games.config.recent_games_hide_title.label"
          }
        },
        {
          key: "recent_games_title",
          label: "Title",
          type: "string",
          defaultValue: "Recent Games",
          i18nKey: {
            label: "plugins.steam.sections.recent_games.config.recent_games_title.label",
            defaultValue: "plugins.steam.sections.recent_games.config.recent_games_title.defaultValue"
          }
        },
        {
          key: "recent_games_max",
          label: "Maximum games",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 games",
          tooltip: "Maximum number of recent games to display. Games are ordered by most recently played.",
          i18nKey: {
            label: "plugins.steam.sections.recent_games.config.recent_games_max.label",
            description: "plugins.steam.sections.recent_games.config.recent_games_max.description",
            tooltip: "plugins.steam.sections.recent_games.config.recent_games_max.tooltip"
          }
        },
        {
          key: "recent_games_style",
          label: "Display style",
          type: "select",
          defaultValue: "list",
          description: "Choose how games are displayed",
          options: [
            { value: "list", label: "List" },
            { value: "compact", label: "Compact Grid (5 per row)" }
          ],
          i18nKey: {
            label: "plugins.steam.sections.recent_games.config.recent_games_style.label",
            description: "plugins.steam.sections.recent_games.config.recent_games_style.description",
            options: {
              "list": "plugins.steam.sections.recent_games.config.recent_games_style.options.list",
              "compact": "plugins.steam.sections.recent_games.config.recent_games_style.options.compact"
            }
          }
        }
        ]
      },
      {
        id: "top_games",
        name: "Top Games",
        description: "Most played games by total playtime",
        i18nKey: {
          name: "plugins.steam.sections.top_games.name",
          description: "plugins.steam.sections.top_games.description"
        },
        configOptions: [
        {
          key: "top_games_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.steam.sections.top_games.config.top_games_hide_title.label"
          }
        },
        {
          key: "top_games_title",
          label: "Title",
          type: "string",
          defaultValue: "Top Games",
          i18nKey: {
            label: "plugins.steam.sections.top_games.config.top_games_title.label",
            defaultValue: "plugins.steam.sections.top_games.config.top_games_title.defaultValue"
          }
        },
        {
          key: "top_games_max",
          label: "Maximum games",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 games",
          tooltip: "Maximum number of top games to display. Games are ordered by total playtime (most played first).",
          i18nKey: {
            label: "plugins.steam.sections.top_games.config.top_games_max.label",
            description: "plugins.steam.sections.top_games.config.top_games_max.description",
            tooltip: "plugins.steam.sections.top_games.config.top_games_max.tooltip"
          }
        },
        {
          key: "top_games_style",
          label: "Display style",
          type: "select",
          defaultValue: "list",
          description: "Choose how games are displayed",
          options: [
            { value: "list", label: "List" },
            { value: "compact", label: "Compact Grid (5 per row)" }
          ],
          i18nKey: {
            label: "plugins.steam.sections.top_games.config.top_games_style.label",
            description: "plugins.steam.sections.top_games.config.top_games_style.description",
            options: {
              "list": "plugins.steam.sections.top_games.config.top_games_style.options.list",
              "compact": "plugins.steam.sections.top_games.config.top_games_style.options.compact"
            }
          }
        }
        ]
      },
      {
        id: "custom",
        name: "Custom",
        description: "Your own drawing, filled with your data on every update",
        i18nKey: {
          name: "plugins.steam.sections.custom.name",
          description: "plugins.steam.sections.custom.description"
        },
        configOptions: [
        {
          key: "custom_design",
          label: "Drawing",
          type: "select",
          defaultValue: "podium",
          options: [
            { value: "podium", label: "Podium" },
            { value: "arcade", label: "Arcade" },
            { value: "own", label: "My own drawing" }
          ],
          i18nKey: {
            label: "plugins.steam.sections.custom.config.custom_design.label",
            options: {
              "podium": "plugins.steam.sections.custom.config.custom_design.options.podium",
              "arcade": "plugins.steam.sections.custom.config.custom_design.options.arcade",
              "own": "plugins.steam.sections.custom.config.custom_design.options.own"
            }
          }
        },
        {
          key: "custom_svg",
          label: "Your drawing",
          type: "drawing",
          description: "An SVG where the names of your data, in double braces, become your numbers.",
          i18nKey: {
            label: "plugins.steam.sections.custom.config.custom_svg.label",
            description: "plugins.steam.sections.custom.config.custom_svg.description"
          }
        },
        {
          key: "custom_svg_narrow",
          label: "Your drawing for phones",
          type: "drawing",
          description: "Shown in a README on a narrow screen",
          i18nKey: {
            label: "plugins.steam.sections.custom.config.custom_svg_narrow.label",
            description: "plugins.steam.sections.custom.config.custom_svg_narrow.description"
          }
        },
        {
          key: "custom_fields",
          label: "Settings of the drawing",
          type: "drawing-fields",
          i18nKey: {
            label: "plugins.steam.sections.custom.config.custom_fields.label"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.steam.displayName",
      description: "plugins.steam.description"
    },
    exampleConfig: {
      "enabled": true,
      "sections": [
        "statistics",
        "recent_games",
        "top_games"
      ]
    },
  },

  wakatime: {
    name: "wakatime",
    displayName: "WakaTime",
    description: "Show the time you spent coding, by language, project, editor and operating system, from WakaTime",
    category: "coding",
    icon: "Timer",
    requiredFields: [],
    essentialConfigKeys: ["token"],
    essentialConfigKeysMetadata: [
        {
          key: "token",
          label: "WakaTime Personal Token",
          type: "password",
          placeholder: "waka_tok_...",
          description: "Your personal OAuth token, not the secret API key: WakaTime made API keys write-only. Open wakatime.com/oauth while signed in and copy the token under \"Your secret OAuth token\".",
          helpUrl: "https://wakatime.com/oauth",
          docKey: "wakatime.token",
          i18nKey: {
            label: "plugins.wakatime.essentialConfig.token.label",
            placeholder: "plugins.wakatime.essentialConfig.token.placeholder",
            description: "plugins.wakatime.essentialConfig.token.description"
          }
        }
    ],
    sections: [
      {
        id: "time",
        name: "Coding Time",
        description: "Total coding time, daily average and best day",
        i18nKey: {
          name: "plugins.wakatime.sections.time.name",
          description: "plugins.wakatime.sections.time.description"
        },
        configOptions: [
        {
          key: "time_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wakatime.sections.time.config.time_hide_title.label"
          }
        },
        {
          key: "time_title",
          label: "Title",
          type: "string",
          defaultValue: "Coding Time",
          i18nKey: {
            label: "plugins.wakatime.sections.time.config.time_title.label",
            defaultValue: "plugins.wakatime.sections.time.config.time_title.defaultValue"
          }
        },
        {
          key: "time_range",
          label: "Period",
          type: "select",
          defaultValue: "last_7_days",
          tooltip: "The period these numbers cover. Sections with the same period share one request to WakaTime. Long periods (last year, all time) can take WakaTime a while to compute: the card then shows the last numbers it had.",
          options: [
            { value: "last_7_days", label: "Last 7 days" },
            { value: "last_30_days", label: "Last 30 days" },
            { value: "last_6_months", label: "Last 6 months" },
            { value: "last_year", label: "Last year" },
            { value: "all_time", label: "All time" }
          ],
          i18nKey: {
            label: "plugins.wakatime.sections.time.config.time_range.label",
            tooltip: "plugins.wakatime.sections.time.config.time_range.tooltip",
            options: {
              "last_7_days": "plugins.wakatime.sections.time.config.time_range.options.last_7_days",
              "last_30_days": "plugins.wakatime.sections.time.config.time_range.options.last_30_days",
              "last_6_months": "plugins.wakatime.sections.time.config.time_range.options.last_6_months",
              "last_year": "plugins.wakatime.sections.time.config.time_range.options.last_year",
              "all_time": "plugins.wakatime.sections.time.config.time_range.options.all_time"
            }
          }
        }
        ]
      },
      {
        id: "languages",
        name: "Languages",
        description: "Time spent in each language",
        i18nKey: {
          name: "plugins.wakatime.sections.languages.name",
          description: "plugins.wakatime.sections.languages.description"
        },
        configOptions: [
        {
          key: "languages_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wakatime.sections.languages.config.languages_hide_title.label"
          }
        },
        {
          key: "languages_title",
          label: "Title",
          type: "string",
          defaultValue: "Languages",
          i18nKey: {
            label: "plugins.wakatime.sections.languages.config.languages_title.label",
            defaultValue: "plugins.wakatime.sections.languages.config.languages_title.defaultValue"
          }
        },
        {
          key: "languages_range",
          label: "Period",
          type: "select",
          defaultValue: "last_7_days",
          tooltip: "The period these numbers cover. Sections with the same period share one request to WakaTime. Long periods (last year, all time) can take WakaTime a while to compute: the card then shows the last numbers it had.",
          options: [
            { value: "last_7_days", label: "Last 7 days" },
            { value: "last_30_days", label: "Last 30 days" },
            { value: "last_6_months", label: "Last 6 months" },
            { value: "last_year", label: "Last year" },
            { value: "all_time", label: "All time" }
          ],
          i18nKey: {
            label: "plugins.wakatime.sections.languages.config.languages_range.label",
            tooltip: "plugins.wakatime.sections.languages.config.languages_range.tooltip",
            options: {
              "last_7_days": "plugins.wakatime.sections.languages.config.languages_range.options.last_7_days",
              "last_30_days": "plugins.wakatime.sections.languages.config.languages_range.options.last_30_days",
              "last_6_months": "plugins.wakatime.sections.languages.config.languages_range.options.last_6_months",
              "last_year": "plugins.wakatime.sections.languages.config.languages_range.options.last_year",
              "all_time": "plugins.wakatime.sections.languages.config.languages_range.options.all_time"
            }
          }
        },
        {
          key: "languages_max",
          label: "Maximum languages",
          type: "number",
          defaultValue: 8,
          min: 1,
          max: 15,
          step: 1,
          description: "Maximum 15",
          i18nKey: {
            label: "plugins.wakatime.sections.languages.config.languages_max.label",
            description: "plugins.wakatime.sections.languages.config.languages_max.description"
          }
        },
        {
          key: "languages_ignore",
          label: "Ignored languages",
          type: "string",
          defaultValue: "",
          description: "Comma-separated list of languages to hide",
          placeholder: "Markdown, JSON, Other",
          tooltip: "The percentages are taken over the languages that remain.",
          i18nKey: {
            label: "plugins.wakatime.sections.languages.config.languages_ignore.label",
            description: "plugins.wakatime.sections.languages.config.languages_ignore.description",
            tooltip: "plugins.wakatime.sections.languages.config.languages_ignore.tooltip",
            placeholder: "plugins.wakatime.sections.languages.config.languages_ignore.placeholder"
          }
        }
        ]
      },
      {
        id: "projects",
        name: "Projects",
        description: "Time spent in each project",
        i18nKey: {
          name: "plugins.wakatime.sections.projects.name",
          description: "plugins.wakatime.sections.projects.description"
        },
        configOptions: [
        {
          key: "projects_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wakatime.sections.projects.config.projects_hide_title.label"
          }
        },
        {
          key: "projects_title",
          label: "Title",
          type: "string",
          defaultValue: "Projects",
          i18nKey: {
            label: "plugins.wakatime.sections.projects.config.projects_title.label",
            defaultValue: "plugins.wakatime.sections.projects.config.projects_title.defaultValue"
          }
        },
        {
          key: "projects_range",
          label: "Period",
          type: "select",
          defaultValue: "last_7_days",
          tooltip: "The period these numbers cover. Sections with the same period share one request to WakaTime. Long periods (last year, all time) can take WakaTime a while to compute: the card then shows the last numbers it had.",
          options: [
            { value: "last_7_days", label: "Last 7 days" },
            { value: "last_30_days", label: "Last 30 days" },
            { value: "last_6_months", label: "Last 6 months" },
            { value: "last_year", label: "Last year" },
            { value: "all_time", label: "All time" }
          ],
          i18nKey: {
            label: "plugins.wakatime.sections.projects.config.projects_range.label",
            tooltip: "plugins.wakatime.sections.projects.config.projects_range.tooltip",
            options: {
              "last_7_days": "plugins.wakatime.sections.projects.config.projects_range.options.last_7_days",
              "last_30_days": "plugins.wakatime.sections.projects.config.projects_range.options.last_30_days",
              "last_6_months": "plugins.wakatime.sections.projects.config.projects_range.options.last_6_months",
              "last_year": "plugins.wakatime.sections.projects.config.projects_range.options.last_year",
              "all_time": "plugins.wakatime.sections.projects.config.projects_range.options.all_time"
            }
          }
        },
        {
          key: "projects_max",
          label: "Maximum projects",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 15,
          step: 1,
          description: "Maximum 15",
          i18nKey: {
            label: "plugins.wakatime.sections.projects.config.projects_max.label",
            description: "plugins.wakatime.sections.projects.config.projects_max.description"
          }
        },
        {
          key: "projects_ignore",
          label: "Hidden projects",
          type: "string",
          defaultValue: "",
          description: "Comma-separated list of projects to hide",
          placeholder: "client-work, secret-project",
          tooltip: "Every project WakaTime tracked shows up, private ones included. List the ones whose name should stay out of your README.",
          i18nKey: {
            label: "plugins.wakatime.sections.projects.config.projects_ignore.label",
            description: "plugins.wakatime.sections.projects.config.projects_ignore.description",
            tooltip: "plugins.wakatime.sections.projects.config.projects_ignore.tooltip",
            placeholder: "plugins.wakatime.sections.projects.config.projects_ignore.placeholder"
          }
        }
        ]
      },
      {
        id: "editors",
        name: "Editors",
        description: "Time spent in each editor",
        i18nKey: {
          name: "plugins.wakatime.sections.editors.name",
          description: "plugins.wakatime.sections.editors.description"
        },
        configOptions: [
        {
          key: "editors_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wakatime.sections.editors.config.editors_hide_title.label"
          }
        },
        {
          key: "editors_title",
          label: "Title",
          type: "string",
          defaultValue: "Editors",
          i18nKey: {
            label: "plugins.wakatime.sections.editors.config.editors_title.label",
            defaultValue: "plugins.wakatime.sections.editors.config.editors_title.defaultValue"
          }
        },
        {
          key: "editors_range",
          label: "Period",
          type: "select",
          defaultValue: "last_7_days",
          tooltip: "The period these numbers cover. Sections with the same period share one request to WakaTime. Long periods (last year, all time) can take WakaTime a while to compute: the card then shows the last numbers it had.",
          options: [
            { value: "last_7_days", label: "Last 7 days" },
            { value: "last_30_days", label: "Last 30 days" },
            { value: "last_6_months", label: "Last 6 months" },
            { value: "last_year", label: "Last year" },
            { value: "all_time", label: "All time" }
          ],
          i18nKey: {
            label: "plugins.wakatime.sections.editors.config.editors_range.label",
            tooltip: "plugins.wakatime.sections.editors.config.editors_range.tooltip",
            options: {
              "last_7_days": "plugins.wakatime.sections.editors.config.editors_range.options.last_7_days",
              "last_30_days": "plugins.wakatime.sections.editors.config.editors_range.options.last_30_days",
              "last_6_months": "plugins.wakatime.sections.editors.config.editors_range.options.last_6_months",
              "last_year": "plugins.wakatime.sections.editors.config.editors_range.options.last_year",
              "all_time": "plugins.wakatime.sections.editors.config.editors_range.options.all_time"
            }
          }
        },
        {
          key: "editors_max",
          label: "Maximum editors",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 15,
          step: 1,
          description: "Maximum 15",
          i18nKey: {
            label: "plugins.wakatime.sections.editors.config.editors_max.label",
            description: "plugins.wakatime.sections.editors.config.editors_max.description"
          }
        }
        ]
      },
      {
        id: "operating_systems",
        name: "Operating Systems",
        description: "Time spent in each operating system",
        i18nKey: {
          name: "plugins.wakatime.sections.operating_systems.name",
          description: "plugins.wakatime.sections.operating_systems.description"
        },
        configOptions: [
        {
          key: "operating_systems_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wakatime.sections.operating_systems.config.operating_systems_hide_title.label"
          }
        },
        {
          key: "operating_systems_title",
          label: "Title",
          type: "string",
          defaultValue: "Operating Systems",
          i18nKey: {
            label: "plugins.wakatime.sections.operating_systems.config.operating_systems_title.label",
            defaultValue: "plugins.wakatime.sections.operating_systems.config.operating_systems_title.defaultValue"
          }
        },
        {
          key: "operating_systems_range",
          label: "Period",
          type: "select",
          defaultValue: "last_7_days",
          tooltip: "The period these numbers cover. Sections with the same period share one request to WakaTime. Long periods (last year, all time) can take WakaTime a while to compute: the card then shows the last numbers it had.",
          options: [
            { value: "last_7_days", label: "Last 7 days" },
            { value: "last_30_days", label: "Last 30 days" },
            { value: "last_6_months", label: "Last 6 months" },
            { value: "last_year", label: "Last year" },
            { value: "all_time", label: "All time" }
          ],
          i18nKey: {
            label: "plugins.wakatime.sections.operating_systems.config.operating_systems_range.label",
            tooltip: "plugins.wakatime.sections.operating_systems.config.operating_systems_range.tooltip",
            options: {
              "last_7_days": "plugins.wakatime.sections.operating_systems.config.operating_systems_range.options.last_7_days",
              "last_30_days": "plugins.wakatime.sections.operating_systems.config.operating_systems_range.options.last_30_days",
              "last_6_months": "plugins.wakatime.sections.operating_systems.config.operating_systems_range.options.last_6_months",
              "last_year": "plugins.wakatime.sections.operating_systems.config.operating_systems_range.options.last_year",
              "all_time": "plugins.wakatime.sections.operating_systems.config.operating_systems_range.options.all_time"
            }
          }
        },
        {
          key: "operating_systems_max",
          label: "Maximum operating systems",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 15,
          step: 1,
          description: "Maximum 15",
          i18nKey: {
            label: "plugins.wakatime.sections.operating_systems.config.operating_systems_max.label",
            description: "plugins.wakatime.sections.operating_systems.config.operating_systems_max.description"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.wakatime.displayName",
      description: "plugins.wakatime.description"
    },
    exampleConfig: {
      "enabled": true,
      "sections": [
        "time",
        "languages",
        "editors"
      ]
    },
  },

  websites: {
    name: "websites",
    displayName: "Websites",
    description: "Showcase your own websites, with thumbnails pulled from each page",
    category: "profile",
    icon: "Globe",
    requiredFields: [],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "websites",
        name: "Websites",
        description: "A showcase of the websites you add, with page thumbnail, title and description",
        i18nKey: {
          name: "plugins.websites.sections.websites.name",
          description: "plugins.websites.sections.websites.description"
        },
        configOptions: [
        {
          key: "websites_variant",
          label: "Style",
          type: "select",
          defaultValue: "grid",
          description: "Choose how the websites are laid out",
          options: [
            { value: "grid", label: "Grid (cards with a big thumbnail)" },
            { value: "list", label: "List (compact rows with favicon)" },
            { value: "featured", label: "Featured (first site highlighted, rest as a list)" },
            { value: "banner", label: "Banner (a wide drawing for each site)" },
            { value: "pill", label: "Pill (a small button for each site)" }
          ],
          i18nKey: {
            label: "plugins.websites.sections.websites.config.websites_variant.label",
            description: "plugins.websites.sections.websites.config.websites_variant.description",
            options: {
              "grid": "plugins.websites.sections.websites.config.websites_variant.options.grid",
              "list": "plugins.websites.sections.websites.config.websites_variant.options.list",
              "featured": "plugins.websites.sections.websites.config.websites_variant.options.featured",
              "banner": "plugins.websites.sections.websites.config.websites_variant.options.banner",
              "pill": "plugins.websites.sections.websites.config.websites_variant.options.pill"
            }
          }
        },
        {
          key: "websites_items",
          label: "Websites",
          type: "object-array",
          defaultValue: [],
          description: "The websites to show. Only the URL is required.",
          tooltip: "Add one entry per website. Title, description and image are filled in automatically from the page's Open Graph tags when 'Fill in from the page' is on — anything you type here wins over what is detected.",
          itemFields: [
            {
              key: "url",
              label: "URL",
              type: "string",
              placeholder: "https://my-portfolio.dev",
              description: "Must be an https:// address",
              required: true,
              i18nKey: {
                "label": "plugins.websites.sections.websites.config.websites_items.items.url.label",
                "placeholder": "plugins.websites.sections.websites.config.websites_items.items.url.placeholder",
                "description": "plugins.websites.sections.websites.config.websites_items.items.url.description"
              }
            },
            {
              key: "title",
              label: "Title",
              type: "string",
              placeholder: "My Portfolio",
              i18nKey: {
                "label": "plugins.websites.sections.websites.config.websites_items.items.title.label",
                "placeholder": "plugins.websites.sections.websites.config.websites_items.items.title.placeholder"
              }
            },
            {
              key: "description",
              label: "Description",
              type: "string",
              placeholder: "Personal site built with Astro",
              i18nKey: {
                "label": "plugins.websites.sections.websites.config.websites_items.items.description.label",
                "placeholder": "plugins.websites.sections.websites.config.websites_items.items.description.placeholder"
              }
            },
            {
              key: "image_source",
              label: "Thumbnail",
              type: "select",
              description: "The screenshot is 1200x630, taken without cookie banners or ads, and refreshed once a week. If it fails, the preview image is used.",
              options: [
                { value: "auto", label: "The page's preview image (Open Graph)" },
                { value: "screenshot", label: "A screenshot of the page" },
                { value: "custom", label: "My own image (upload one or paste a URL)" }
              ],
              i18nKey: {
                "label": "plugins.websites.sections.websites.config.websites_items.items.image_source.label",
                "description": "plugins.websites.sections.websites.config.websites_items.items.image_source.description",
                "options": {
                  "auto": "plugins.websites.sections.websites.config.websites_items.items.image_source.options.auto",
                  "screenshot": "plugins.websites.sections.websites.config.websites_items.items.image_source.options.screenshot",
                  "custom": "plugins.websites.sections.websites.config.websites_items.items.image_source.options.custom"
                }
              }
            },
            {
              key: "image",
              label: "Own image",
              type: "image",
              description: "Upload a PNG, JPEG or WebP, or paste an https:// address. Used when the thumbnail is 'My own image'.",
              i18nKey: {
                "label": "plugins.websites.sections.websites.config.websites_items.items.image.label",
                "description": "plugins.websites.sections.websites.config.websites_items.items.image.description"
              }
            }
          ],
          maxItems: 12,
          i18nKey: {
            label: "plugins.websites.sections.websites.config.websites_items.label",
            description: "plugins.websites.sections.websites.config.websites_items.description",
            tooltip: "plugins.websites.sections.websites.config.websites_items.tooltip"
          }
        },
        {
          key: "websites_max",
          label: "Maximum websites",
          type: "number",
          defaultValue: 6,
          min: 1,
          max: 12,
          step: 1,
          description: "Maximum 12 websites",
          tooltip: "Websites beyond this limit are not fetched or displayed.",
          i18nKey: {
            label: "plugins.websites.sections.websites.config.websites_max.label",
            description: "plugins.websites.sections.websites.config.websites_max.description",
            tooltip: "plugins.websites.sections.websites.config.websites_max.tooltip"
          }
        },
        {
          key: "websites_autofill",
          label: "Fill in from the page",
          type: "boolean",
          defaultValue: true,
          description: "Read title, description and thumbnail from each page's Open Graph tags",
          tooltip: "Turn this off to use only what you typed. With it on, each website is fetched once per generation to read its <meta> tags — that makes generation slower and depends on the site being reachable.",
          i18nKey: {
            label: "plugins.websites.sections.websites.config.websites_autofill.label",
            description: "plugins.websites.sections.websites.config.websites_autofill.description",
            tooltip: "plugins.websites.sections.websites.config.websites_autofill.tooltip"
          }
        },
        {
          key: "websites_show_thumbnail",
          label: "Show thumbnail",
          type: "boolean",
          defaultValue: true,
          tooltip: "When off, the Grid and Featured styles fall back to a favicon-only layout.",
          i18nKey: {
            label: "plugins.websites.sections.websites.config.websites_show_thumbnail.label",
            tooltip: "plugins.websites.sections.websites.config.websites_show_thumbnail.tooltip"
          }
        },
        {
          key: "websites_show_description",
          label: "Show description",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.websites.sections.websites.config.websites_show_description.label"
          }
        },
        {
          key: "websites_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.websites.sections.websites.config.websites_hide_title.label"
          }
        },
        {
          key: "websites_title",
          label: "Title",
          type: "string",
          defaultValue: "Websites",
          i18nKey: {
            label: "plugins.websites.sections.websites.config.websites_title.label",
            defaultValue: "plugins.websites.sections.websites.config.websites_title.defaultValue"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.websites.displayName",
      description: "plugins.websites.description"
    },
    exampleConfig: {
      "enabled": true,
      "sections": [
        "websites"
      ],
      "websites_items": [
        {
          "url": "https://weebprofile.lucashdo.com"
        },
        {
          "url": "https://github.com",
          "title": "GitHub"
        }
      ],
      "websites_variant": "grid"
    },
  },

  wow_forever: {
    name: "wow_forever",
    displayName: "WoW Forever",
    description: "Show your World of Warcraft: Forever character: gear, stats, professions, reputations, talents and more",
    category: "gaming",
    icon: "Swords",
    requiredFields: ["character"],
    essentialConfigKeys: [],
    essentialConfigKeysMetadata: [

    ],
    sections: [
      {
        id: "character",
        name: "Character",
        description: "Your character's render, level, race, class, guild and item level",
        i18nKey: {
          name: "plugins.wow_forever.sections.character.name",
          description: "plugins.wow_forever.sections.character.description"
        },
        configOptions: [
        {
          key: "character",
          label: "Character",
          type: "string",
          defaultValue: "",
          description: "Name and surname, or the character's armory link (Blizzard's or wowforeverdata.com)",
          placeholder: "Anduin Wrynn",
          required: true,
          tooltip: "Forever characters have no realm: the name and the surname identify one per region. Blizzard shows a character from level 10, after it logs out, and draws its picture some hours later.",
          i18nKey: {
            label: "plugins.wow_forever.sections.character.config.character.label",
            description: "plugins.wow_forever.sections.character.config.character.description",
            tooltip: "plugins.wow_forever.sections.character.config.character.tooltip",
            placeholder: "plugins.wow_forever.sections.character.config.character.placeholder"
          }
        },
        {
          key: "region",
          label: "Region",
          type: "select",
          defaultValue: "auto",
          description: "The region the character plays in. Any region searches all four; Blizzard's armory link sets it on its own.",
          options: [
            { value: "auto", label: "Any region" },
            { value: "us", label: "Americas (US)" },
            { value: "eu", label: "Europe (EU)" },
            { value: "kr", label: "Korea (KR)" },
            { value: "tw", label: "Taiwan (TW)" }
          ],
          i18nKey: {
            label: "plugins.wow_forever.sections.character.config.region.label",
            description: "plugins.wow_forever.sections.character.config.region.description",
            options: {
              "auto": "plugins.wow_forever.sections.character.config.region.options.auto",
              "us": "plugins.wow_forever.sections.character.config.region.options.us",
              "eu": "plugins.wow_forever.sections.character.config.region.options.eu",
              "kr": "plugins.wow_forever.sections.character.config.region.options.kr",
              "tw": "plugins.wow_forever.sections.character.config.region.options.tw"
            }
          }
        },
        {
          key: "character_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.character.config.character_hide_title.label"
          }
        },
        {
          key: "character_title",
          label: "Title",
          type: "string",
          defaultValue: "Character",
          i18nKey: {
            label: "plugins.wow_forever.sections.character.config.character_title.label",
            defaultValue: "plugins.wow_forever.sections.character.config.character_title.defaultValue"
          }
        },
        {
          key: "character_image",
          label: "Picture",
          type: "select",
          defaultValue: "render",
          description: "The full-body render (about 300 KB in the card), the portrait (4 KB) or no picture",
          options: [
            { value: "render", label: "Full-body render" },
            { value: "avatar", label: "Portrait" },
            { value: "none", label: "None" }
          ],
          i18nKey: {
            label: "plugins.wow_forever.sections.character.config.character_image.label",
            description: "plugins.wow_forever.sections.character.config.character_image.description",
            options: {
              "render": "plugins.wow_forever.sections.character.config.character_image.options.render",
              "avatar": "plugins.wow_forever.sections.character.config.character_image.options.avatar",
              "none": "plugins.wow_forever.sections.character.config.character_image.options.none"
            }
          }
        }
        ]
      },
      {
        id: "equipment",
        name: "Equipment",
        description: "The items the character wears, with their quality and item level",
        i18nKey: {
          name: "plugins.wow_forever.sections.equipment.name",
          description: "plugins.wow_forever.sections.equipment.description"
        },
        configOptions: [
        {
          key: "equipment_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_hide_title.label"
          }
        },
        {
          key: "equipment_title",
          label: "Title",
          type: "string",
          defaultValue: "Equipment",
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_title.label",
            defaultValue: "plugins.wow_forever.sections.equipment.config.equipment_title.defaultValue"
          }
        },
        {
          key: "equipment_max",
          label: "Maximum items",
          type: "number",
          defaultValue: 17,
          min: 1,
          max: 17,
          description: "Items in slot order, from the head down to the weapons. Shirt, tabard and ammo are left out.",
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_max.label",
            description: "plugins.wow_forever.sections.equipment.config.equipment_max.description"
          }
        },
        {
          key: "equipment_show_icons",
          label: "Show item icons",
          type: "boolean",
          defaultValue: true,
          description: "Each item's icon in a frame of its quality color (about 2 KB each)",
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_icons.label",
            description: "plugins.wow_forever.sections.equipment.config.equipment_show_icons.description"
          }
        },
        {
          key: "equipment_show_head",
          label: "Show head",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_head.label"
          }
        },
        {
          key: "equipment_show_neck",
          label: "Show neck",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_neck.label"
          }
        },
        {
          key: "equipment_show_shoulder",
          label: "Show shoulders",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_shoulder.label"
          }
        },
        {
          key: "equipment_show_back",
          label: "Show back",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_back.label"
          }
        },
        {
          key: "equipment_show_chest",
          label: "Show chest",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_chest.label"
          }
        },
        {
          key: "equipment_show_wrist",
          label: "Show wrist",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_wrist.label"
          }
        },
        {
          key: "equipment_show_hands",
          label: "Show hands",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_hands.label"
          }
        },
        {
          key: "equipment_show_waist",
          label: "Show waist",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_waist.label"
          }
        },
        {
          key: "equipment_show_legs",
          label: "Show legs",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_legs.label"
          }
        },
        {
          key: "equipment_show_feet",
          label: "Show feet",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_feet.label"
          }
        },
        {
          key: "equipment_show_finger_1",
          label: "Show ring 1",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_finger_1.label"
          }
        },
        {
          key: "equipment_show_finger_2",
          label: "Show ring 2",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_finger_2.label"
          }
        },
        {
          key: "equipment_show_trinket_1",
          label: "Show trinket 1",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_trinket_1.label"
          }
        },
        {
          key: "equipment_show_trinket_2",
          label: "Show trinket 2",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_trinket_2.label"
          }
        },
        {
          key: "equipment_show_main_hand",
          label: "Show main hand",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_main_hand.label"
          }
        },
        {
          key: "equipment_show_off_hand",
          label: "Show off hand",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_off_hand.label"
          }
        },
        {
          key: "equipment_show_ranged",
          label: "Show ranged or relic",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.equipment.config.equipment_show_ranged.label"
          }
        }
        ]
      },
      {
        id: "stats",
        name: "Attributes",
        description: "Health, power, primary attributes and armor",
        i18nKey: {
          name: "plugins.wow_forever.sections.stats.name",
          description: "plugins.wow_forever.sections.stats.description"
        },
        configOptions: [
        {
          key: "stats_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_hide_title.label"
          }
        },
        {
          key: "stats_title",
          label: "Title",
          type: "string",
          defaultValue: "Attributes",
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_title.label",
            defaultValue: "plugins.wow_forever.sections.stats.config.stats_title.defaultValue"
          }
        },
        {
          key: "stats_show_health",
          label: "Show health",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_show_health.label"
          }
        },
        {
          key: "stats_show_power",
          label: "Show mana, rage or energy",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_show_power.label"
          }
        },
        {
          key: "stats_show_strength",
          label: "Show strength",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_show_strength.label"
          }
        },
        {
          key: "stats_show_agility",
          label: "Show agility",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_show_agility.label"
          }
        },
        {
          key: "stats_show_stamina",
          label: "Show stamina",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_show_stamina.label"
          }
        },
        {
          key: "stats_show_intellect",
          label: "Show intellect",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_show_intellect.label"
          }
        },
        {
          key: "stats_show_spirit",
          label: "Show spirit",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_show_spirit.label"
          }
        },
        {
          key: "stats_show_armor",
          label: "Show armor",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.stats.config.stats_show_armor.label"
          }
        }
        ]
      },
      {
        id: "journey",
        name: "Journey",
        description: "Lifetime numbers: kills, deaths, quests, dungeons, flight paths and more",
        i18nKey: {
          name: "plugins.wow_forever.sections.journey.name",
          description: "plugins.wow_forever.sections.journey.description"
        },
        configOptions: [
        {
          key: "journey_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_hide_title.label"
          }
        },
        {
          key: "journey_title",
          label: "Title",
          type: "string",
          defaultValue: "Journey",
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_title.label",
            defaultValue: "plugins.wow_forever.sections.journey.config.journey_title.defaultValue"
          }
        },
        {
          key: "journey_show_kills",
          label: "Show kills",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_show_kills.label"
          }
        },
        {
          key: "journey_show_deaths",
          label: "Show deaths",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_show_deaths.label"
          }
        },
        {
          key: "journey_show_quests",
          label: "Show quests",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_show_quests.label"
          }
        },
        {
          key: "journey_show_dungeons",
          label: "Show dungeons entered",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_show_dungeons.label"
          }
        },
        {
          key: "journey_show_killing_blows",
          label: "Show killing blows",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_show_killing_blows.label"
          }
        },
        {
          key: "journey_show_flight_paths",
          label: "Show flight paths",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_show_flight_paths.label"
          }
        },
        {
          key: "journey_show_hearthstones",
          label: "Show hearthstones",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_show_hearthstones.label"
          }
        },
        {
          key: "journey_show_duels_won",
          label: "Show duels won",
          type: "boolean",
          defaultValue: true,
          i18nKey: {
            label: "plugins.wow_forever.sections.journey.config.journey_show_duels_won.label"
          }
        }
        ]
      },
      {
        id: "professions",
        name: "Professions",
        description: "Primary and secondary professions, with their skill",
        i18nKey: {
          name: "plugins.wow_forever.sections.professions.name",
          description: "plugins.wow_forever.sections.professions.description"
        },
        configOptions: [
        {
          key: "professions_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.professions.config.professions_hide_title.label"
          }
        },
        {
          key: "professions_title",
          label: "Title",
          type: "string",
          defaultValue: "Professions",
          i18nKey: {
            label: "plugins.wow_forever.sections.professions.config.professions_title.label",
            defaultValue: "plugins.wow_forever.sections.professions.config.professions_title.defaultValue"
          }
        },
        {
          key: "professions_hide",
          label: "Hide professions",
          type: "array",
          defaultValue: [],
          description: "Professions to leave out, by name",
          placeholder: "Cooking",
          i18nKey: {
            label: "plugins.wow_forever.sections.professions.config.professions_hide.label",
            description: "plugins.wow_forever.sections.professions.config.professions_hide.description",
            placeholder: "plugins.wow_forever.sections.professions.config.professions_hide.placeholder"
          }
        }
        ]
      },
      {
        id: "reputations",
        name: "Reputations",
        description: "Standing with each faction, the highest first",
        i18nKey: {
          name: "plugins.wow_forever.sections.reputations.name",
          description: "plugins.wow_forever.sections.reputations.description"
        },
        configOptions: [
        {
          key: "reputations_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.reputations.config.reputations_hide_title.label"
          }
        },
        {
          key: "reputations_title",
          label: "Title",
          type: "string",
          defaultValue: "Reputations",
          i18nKey: {
            label: "plugins.wow_forever.sections.reputations.config.reputations_title.label",
            defaultValue: "plugins.wow_forever.sections.reputations.config.reputations_title.defaultValue"
          }
        },
        {
          key: "reputations_max",
          label: "Maximum factions",
          type: "number",
          defaultValue: 6,
          min: 1,
          max: 15,
          description: "Highest standing first",
          i18nKey: {
            label: "plugins.wow_forever.sections.reputations.config.reputations_max.label",
            description: "plugins.wow_forever.sections.reputations.config.reputations_max.description"
          }
        },
        {
          key: "reputations_hide",
          label: "Hide factions",
          type: "array",
          defaultValue: [],
          description: "Factions to leave out, by name",
          placeholder: "Gadgetzan",
          i18nKey: {
            label: "plugins.wow_forever.sections.reputations.config.reputations_hide.label",
            description: "plugins.wow_forever.sections.reputations.config.reputations_hide.description",
            placeholder: "plugins.wow_forever.sections.reputations.config.reputations_hide.placeholder"
          }
        }
        ]
      },
      {
        id: "talents",
        name: "Talents",
        description: "Points spent in each talent tree of the active specialization",
        i18nKey: {
          name: "plugins.wow_forever.sections.talents.name",
          description: "plugins.wow_forever.sections.talents.description"
        },
        configOptions: [
        {
          key: "talents_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.talents.config.talents_hide_title.label"
          }
        },
        {
          key: "talents_title",
          label: "Title",
          type: "string",
          defaultValue: "Talents",
          i18nKey: {
            label: "plugins.wow_forever.sections.talents.config.talents_title.label",
            defaultValue: "plugins.wow_forever.sections.talents.config.talents_title.defaultValue"
          }
        }
        ]
      },
      {
        id: "dungeons",
        name: "Dungeons",
        description: "Dungeon bosses defeated, and how many times",
        i18nKey: {
          name: "plugins.wow_forever.sections.dungeons.name",
          description: "plugins.wow_forever.sections.dungeons.description"
        },
        configOptions: [
        {
          key: "dungeons_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.dungeons.config.dungeons_hide_title.label"
          }
        },
        {
          key: "dungeons_title",
          label: "Title",
          type: "string",
          defaultValue: "Dungeons",
          i18nKey: {
            label: "plugins.wow_forever.sections.dungeons.config.dungeons_title.label",
            defaultValue: "plugins.wow_forever.sections.dungeons.config.dungeons_title.defaultValue"
          }
        },
        {
          key: "dungeons_max",
          label: "Maximum bosses",
          type: "number",
          defaultValue: 8,
          min: 1,
          max: 20,
          description: "Most kills first",
          i18nKey: {
            label: "plugins.wow_forever.sections.dungeons.config.dungeons_max.label",
            description: "plugins.wow_forever.sections.dungeons.config.dungeons_max.description"
          }
        }
        ]
      },
      {
        id: "achievements",
        name: "Achievements",
        description: "The latest achievements, with their icon and date",
        i18nKey: {
          name: "plugins.wow_forever.sections.achievements.name",
          description: "plugins.wow_forever.sections.achievements.description"
        },
        configOptions: [
        {
          key: "achievements_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.achievements.config.achievements_hide_title.label"
          }
        },
        {
          key: "achievements_title",
          label: "Title",
          type: "string",
          defaultValue: "Achievements",
          i18nKey: {
            label: "plugins.wow_forever.sections.achievements.config.achievements_title.label",
            defaultValue: "plugins.wow_forever.sections.achievements.config.achievements_title.defaultValue"
          }
        },
        {
          key: "achievements_max",
          label: "Maximum achievements",
          type: "number",
          defaultValue: 5,
          min: 1,
          max: 10,
          description: "The latest first",
          i18nKey: {
            label: "plugins.wow_forever.sections.achievements.config.achievements_max.label",
            description: "plugins.wow_forever.sections.achievements.config.achievements_max.description"
          }
        }
        ]
      },
      {
        id: "collection",
        name: "Collection",
        description: "Mounts, pets and toys",
        i18nKey: {
          name: "plugins.wow_forever.sections.collection.name",
          description: "plugins.wow_forever.sections.collection.description"
        },
        configOptions: [
        {
          key: "collection_hide_title",
          label: "Hide title",
          type: "boolean",
          defaultValue: false,
          i18nKey: {
            label: "plugins.wow_forever.sections.collection.config.collection_hide_title.label"
          }
        },
        {
          key: "collection_title",
          label: "Title",
          type: "string",
          defaultValue: "Collection",
          i18nKey: {
            label: "plugins.wow_forever.sections.collection.config.collection_title.label",
            defaultValue: "plugins.wow_forever.sections.collection.config.collection_title.defaultValue"
          }
        }
        ]
      }
    ],
    i18nKey: {
      displayName: "plugins.wow_forever.displayName",
      description: "plugins.wow_forever.description"
    },
    exampleConfig: {
      "enabled": true,
      "sections": [
        "character",
        "equipment",
        "stats"
      ],
      "character": "Anduin Wrynn"
    },
  },
} as const satisfies Record<string, PluginMetadata>

/**
 * Helper functions para trabalhar com metadata
 */

export function getPluginMetadata(pluginName: string): PluginMetadata | undefined {
  return (PLUGINS_METADATA as Record<string, PluginMetadata>)[pluginName]
}

export function getAllPluginsMetadata(): PluginMetadata[] {
  return Object.values(PLUGINS_METADATA)
}

export function getPluginSections(pluginName: string): PluginSection[] {
  const plugin = (PLUGINS_METADATA as Record<string, PluginMetadata>)[pluginName]
  return plugin?.sections || []
}

export function getPluginCategory(pluginName: string): PluginCategory | undefined {
  return (PLUGINS_METADATA as Record<string, PluginMetadata>)[pluginName]?.category
}

export function getPluginsByCategory(category: PluginCategory): PluginMetadata[] {
  return Object.values(PLUGINS_METADATA).filter((plugin) => plugin.category === category)
}

/**
 * Retorna plugins agrupados por categoria
 */
export function getPluginsGroupedByCategory(): Record<PluginCategory, PluginMetadata[]> {
  const grouped = Object.fromEntries(PLUGIN_CATEGORIES.map((category) => [category, []])) as unknown as Record<
    PluginCategory,
    PluginMetadata[]
  >

  Object.values(PLUGINS_METADATA).forEach((plugin) => {
    grouped[plugin.category].push(plugin)
  })
  
  return grouped
}

/**
 * Retorna as opções de configuração de uma seção específica
 */
export function getSectionConfigOptions(
  pluginName: string,
  sectionId: string
): SectionConfigOption[] {
  const plugin = (PLUGINS_METADATA as Record<string, PluginMetadata>)[pluginName]
  if (!plugin) {
    return []
  }
  
  const section = plugin.sections.find((s) => s.id === sectionId)
  return section?.configOptions || []
}

/**
 * Valida se um nome de plugin é válido
 */
export function isValidPluginName(name: string): name is keyof typeof PLUGINS_METADATA {
  return name in PLUGINS_METADATA
}

/**
 * Valida se uma categoria é válida
 */
export function isValidCategory(category: string): category is PluginCategory {
  return isPluginCategory(category)
}

/**
 * Valida se um objeto é um PluginMetadata válido
 */
export function isValidPluginMetadata(obj: any): obj is PluginMetadata {
  if (!obj || typeof obj !== 'object') {
    return false
  }
  
  return (
    typeof obj.name === 'string' &&
    typeof obj.displayName === 'string' &&
    typeof obj.description === 'string' &&
    isValidCategory(obj.category) &&
    typeof obj.icon === 'string' &&
    Array.isArray(obj.requiredFields) &&
    Array.isArray(obj.essentialConfigKeys) &&
    Array.isArray(obj.essentialConfigKeysMetadata) &&
    Array.isArray(obj.sections)
  )
}

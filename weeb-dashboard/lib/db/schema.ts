import { sqliteTable, text, integer, index, unique } from "drizzle-orm/sqlite-core"

// JSON helper — values are stored as text and JSON.parsed/stringified transparently
const json = <T>(name: string) => text(name, { mode: "json" }).$type<T>()

const uuid = (name: string) => text(name).$defaultFn(() => crypto.randomUUID())

const _now = () =>
  text()
    .$defaultFn(() => new Date().toISOString())
    .notNull()

/**
 * User profiles table
 */
export const profiles = sqliteTable(
  "profiles",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id").notNull().unique(),
    username: text("username"),
    isActive: integer("is_active", { mode: "boolean" }).default(true).notNull(),
    createdAt: text("created_at")
      .$defaultFn(() => new Date().toISOString())
      .notNull(),
    updatedAt: text("updated_at")
      .$defaultFn(() => new Date().toISOString())
      .$onUpdate(() => new Date().toISOString())
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("idx_profiles_user_id").on(table.userId),
    usernameIdx: index("idx_profiles_username").on(table.username),
    activeIdx: index("idx_profiles_active").on(table.isActive),
  })
)

/**
 * Essential configurations table (API keys, tokens, etc.)
 * Never returned in HTTP responses — server-side only.
 */
export const essentialConfigs = sqliteTable(
  "plugin_secrets",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id").notNull(),
    plugin: text("plugin").notNull(),
    key: text("key").notNull(),
    value: text("value").notNull(),
    createdAt: text("created_at")
      .$defaultFn(() => new Date().toISOString())
      .notNull(),
    updatedAt: text("updated_at")
      .$defaultFn(() => new Date().toISOString())
      .$onUpdate(() => new Date().toISOString())
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("idx_essential_configs_user_id").on(table.userId),
    pluginKeyIdx: index("idx_essential_configs_plugin_key").on(table.plugin, table.key),
    userIdPluginKeyUnique: unique("idx_essential_configs_user_plugin_key_unique").on(
      table.userId,
      table.plugin,
      table.key
    ),
  })
)

/**
 * Generated SVGs table
 */
export const svgs = sqliteTable(
  "svgs",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id").notNull(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    entityType: text("entity_type").notNull().default("profile"),
    artifactType: text("artifact_type").notNull().default("profile_card"),
    variant: text("variant").notNull().default("default"),
    style: text("style").notNull().default("default"),
    size: text("size").notNull().default("half"),
    theme: text("theme").default("default"),
    customCss: text("custom_css"),
    pluginsOrder: text("plugins_order"),
    pluginsConfig: json<Record<string, unknown>>("plugins_config")
      .notNull()
      .$default(() => ({})),
    uiConfig: json<Record<string, unknown>>("ui_config")
      .notNull()
      .$default(() => ({})),
    storagePath: text("storage_path"),
    storageUrl: text("storage_url"),
    status: text("status").notNull().default("pending"),
    forceRegenerate: integer("force_regenerate", { mode: "boolean" }).default(false).notNull(),
    dataHash: text("data_hash"),
    lastGeneratedAt: text("last_generated_at"),
    // $onUpdate matters here beyond bookkeeping: the cron decides an SVG is stuck
    // mid-generation by comparing updated_at against a 30-minute threshold. With
    // only $defaultFn (insert-only) the column never moved, so a row marked
    // "generating" carried a weeks-old timestamp and looked stuck immediately.
    updatedAt: text("updated_at")
      .$defaultFn(() => new Date().toISOString())
      .$onUpdate(() => new Date().toISOString())
      .notNull(),
    nextRegenerationAt: text("next_regeneration_at"),
    lastPayloadHash: text("last_payload_hash"),
    failCount: integer("fail_count").notNull().default(0),
    lastError: text("last_error"),
    isPaused: integer("is_paused", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at")
      .$defaultFn(() => new Date().toISOString())
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("idx_svgs_user_id").on(table.userId),
    slugIdx: index("idx_svgs_slug").on(table.slug),
    userIdSlugIdx: index("idx_svgs_user_id_slug").on(table.userId, table.slug),
    statusIdx: index("idx_svgs_status").on(table.status),
    forceRegenerateIdx: index("idx_svgs_force_regenerate").on(table.forceRegenerate),
    // Covers the "which SVGs are due for regeneration" scan (see functions/api/cron/).
    // Leading column is is_paused because it is the one AND-ed around the whole
    // status/next_regeneration_at OR tree -- single-column indexes inside that OR
    // are not usable by SQLite, so without this the cron falls back to a table scan.
    cronDueIdx: index("idx_svgs_cron_due").on(table.isPaused, table.nextRegenerationAt, table.status),
  })
)

/**
 * Templates table
 */
export const templates = sqliteTable(
  "templates",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    svgId: text("svg_id"),
    entityType: text("entity_type").notNull().default("profile"),
    artifactType: text("artifact_type").notNull().default("profile_card"),
    variant: text("variant").notNull().default("default"),
    style: text("style").notNull().default("default"),
    size: text("size").notNull().default("half"),
    theme: text("theme").default("default"),
    customCss: text("custom_css"),
    pluginsOrder: text("plugins_order"),
    pluginsConfig: json<Record<string, unknown>>("plugins_config")
      .notNull()
      .$default(() => ({})),
    uiConfig: json<Record<string, unknown>>("ui_config")
      .notNull()
      .$default(() => ({})),
    isPublic: integer("is_public", { mode: "boolean" }).default(false).notNull(),
    createdAt: text("created_at")
      .$defaultFn(() => new Date().toISOString())
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("idx_templates_user_id").on(table.userId),
    svgIdIdx: index("idx_templates_svg_id").on(table.svgId),
    publicIdx: index("idx_templates_public").on(table.isPublic),
  })
)

/**
 * Template likes table
 */
export const templateLikes = sqliteTable(
  "template_likes",
  {
    id: uuid("id").primaryKey(),
    userId: text("user_id").notNull(),
    templateId: text("template_id").notNull(),
    createdAt: text("created_at")
      .$defaultFn(() => new Date().toISOString())
      .notNull(),
  },
  (table) => ({
    userIdIdx: index("idx_template_likes_user_id").on(table.userId),
    templateIdIdx: index("idx_template_likes_template_id").on(table.templateId),
    userTemplateUnique: unique("idx_template_likes_user_template_unique").on(table.userId, table.templateId),
  })
)

/**
 * Server errors from the Pages Functions, written by functions/api/_middleware.ts.
 * Pages keeps no Functions logs once a request ends -- there is only a live tail --
 * so this table is the only record a 500 leaves. Pruned to ERROR_LOG_RETENTION_DAYS
 * by the cron endpoint.
 */
export const errorLog = sqliteTable(
  "error_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    createdAt: text("created_at")
      .$defaultFn(() => new Date().toISOString())
      .notNull(),
    method: text("method").notNull(),
    // Pathname only: a query string can carry a token.
    path: text("path").notNull(),
    status: integer("status").notNull(),
    message: text("message").notNull(),
    stack: text("stack"),
  },
  (table) => ({
    createdAtIdx: index("idx_error_log_created_at").on(table.createdAt),
  })
)

export type Profile = typeof profiles.$inferSelect
export type NewProfile = typeof profiles.$inferInsert

export type EssentialConfig = typeof essentialConfigs.$inferSelect
export type NewEssentialConfig = typeof essentialConfigs.$inferInsert

export type Svg = typeof svgs.$inferSelect
export type NewSvg = typeof svgs.$inferInsert

export type Template = typeof templates.$inferSelect
export type NewTemplate = typeof templates.$inferInsert

export type TemplateLike = typeof templateLikes.$inferSelect
export type NewTemplateLike = typeof templateLikes.$inferInsert

export type ErrorLogEntry = typeof errorLog.$inferSelect
export type NewErrorLogEntry = typeof errorLog.$inferInsert

/**
 * When each user last started a manual generation (POST /api/svgs/:id/generate).
 * One row per user, claimed with a conditional upsert -- see generation-rate-limit.ts.
 * Kept out of `svgs` so that a database without this migration breaks only that
 * route: every query on `svgs` selects all of its columns.
 */
export const generationStarts = sqliteTable("generation_starts", {
  userId: text("user_id").primaryKey(),
  startedAt: text("started_at").notNull(),
})

export type GenerationStart = typeof generationStarts.$inferSelect

/**
 * Fixed-window counters for the public preview (GET /api/preview), which anyone can
 * call without an account. One row per bucket: `ip:<sha-256 of the address>` for each
 * visitor and `global` for everyone together. Only cache misses are counted -- the
 * requests that spend upstream quota. See preview-rate-limit.ts.
 */
export const previewHits = sqliteTable(
  "preview_hits",
  {
    bucket: text("bucket").primaryKey(),
    windowStart: text("window_start").notNull(),
    count: integer("count").notNull(),
  },
  // The daily prune deletes by window_start.
  (table) => ({
    windowStartIdx: index("idx_preview_hits_window_start").on(table.windowStart),
  })
)

export type PreviewHit = typeof previewHits.$inferSelect

/**
 * Whose account each one was before production had its own login: the rows moved from the old Clerk
 * id to the new one. Written once, by functions/api/_shared/old-account.ts.
 */
export const accountMoves = sqliteTable(
  "account_moves",
  {
    oldUserId: text("old_user_id").primaryKey(),
    newUserId: text("new_user_id").notNull(),
    movedAt: text("moved_at").notNull(),
  },
  (table) => ({
    newUserIdIdx: index("idx_account_moves_new_user_id").on(table.newUserId),
  })
)

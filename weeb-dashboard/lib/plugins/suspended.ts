/**
 * Plugins that are registered but cannot generate a card right now. They stay listed,
 * marked as suspended with the reason (`pluginStatus.reasons.<id>` in the locale files),
 * and the public preview refuses them before spending a generator call.
 *
 * - anilist, 18/11/2026: graphql.anilist.co answers 403 to every request that leaves the
 *   Worker (the same request answers 200 from a laptop), so no AniList card generates:
 *   4 of 4 previews failed. Remove the entry when a preview for an existing account
 *   answers 200 again.
 */
export const SUSPENDED_PLUGINS: ReadonlySet<string> = new Set(["anilist"])

/**
 * Sections whose source refuses us while the rest of the plugin works. The editor says so
 * above the first of them, to everyone, with the text in `pluginStatus.blocked.<id>`.
 *
 * - myanimelist, 07/12/2026: MyAnimeList answers a bot challenge to every profile page asked
 *   from Cloudflare, and its official API does not have this data. jikan-edge keeps serving
 *   the copy it had; a profile it never read gets a 502 (issue #144). Delete the entry when
 *   `/v1/users/<name>/favorites` answers `refreshFailed: false` again.
 */
export const BLOCKED_SECTIONS: Readonly<Record<string, readonly string[]>> = {
  myanimelist: ["anime_favorites", "manga_favorites", "character_favorites", "people_favorites"],
}

export const isSuspended = (pluginId: string): boolean => SUSPENDED_PLUGINS.has(pluginId)

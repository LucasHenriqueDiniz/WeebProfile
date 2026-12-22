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
 * Notices in the editor about sections whose source refuses us while the rest of the plugin
 * works: plugin -> the section it goes above -> its text in `pluginStatus.notices.<key>`.
 * Everyone sees them, with or without an error.
 *
 * - myanimelist, 07/12/2026: MyAnimeList answers a bot challenge to every profile page asked
 *   from Cloudflare, and its official API does not have this data. jikan-edge keeps serving
 *   the copy it had; a profile it never read gets a 502 (issue #144). Delete the entry when
 *   `/v1/users/<name>/favorites` answers `refreshFailed: false` again: the message of a card
 *   that failed for this reason (generation-error.ts) goes with it.
 */
export const SECTION_NOTICES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  myanimelist: { last_activity: "myanimelistActivity", anime_favorites: "myanimelistFavorites" },
}

export const isSuspended = (pluginId: string): boolean => SUSPENDED_PLUGINS.has(pluginId)

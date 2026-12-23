/**
 * What the `github` and `github_repo` plugins say about the token they share, so the same
 * problem reads the same in both. The dashboard has no field for it outside the GitHub
 * plugin of a profile card, and translates the rejection by "401 Bad credentials"
 * (weeb-dashboard/lib/plugins/generation-error.ts).
 */

const WHERE = "in the GitHub plugin, in the editor of a profile card."

export const GITHUB_TOKEN_REQUIRED = `GitHub Classic Token is required. Save it ${WHERE}`

export const GITHUB_TOKEN_REJECTED =
  "GitHub rejected the token (401 Bad credentials): it is invalid, expired or revoked. " +
  `Create a new classic token and save it ${WHERE}`

/** Whether GitHub refused the token itself, not what it may read: every request fails the same way. */
export function isGithubAuthError(error: unknown): boolean {
  const e = error as { status?: number; response?: { status?: number }; message?: string } | null | undefined
  return e?.status === 401 || e?.response?.status === 401 || /Bad credentials/i.test(e?.message ?? String(error))
}

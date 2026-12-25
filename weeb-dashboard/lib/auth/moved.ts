/**
 * The site changed address and login at once. Who had an account at the old one arrives signed out:
 * the inline script of index.html, which sends them here, leaves this for the login page to say so.
 */
export const MOVED_KEY = "weeb:moved"

export function cameFromOldAddress(): boolean {
  try {
    return sessionStorage.getItem(MOVED_KEY) !== null
  } catch {
    return false
  }
}

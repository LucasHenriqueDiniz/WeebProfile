/**
 * A Riot ID is what the client shows under a player's name: "Name#TAG". The name has 3 to
 * 16 characters and the tag 3 to 5, in any alphabet, spaces included.
 */

export interface RiotId {
  name: string
  tag: string
}

const HOW = "Write it as Name#TAG, for example Poro Snacks#BR1."

/** Invisible characters come along when the ID is copied from the game client. */
const INVISIBLE = /\p{Cf}/gu

const length = (text: string): number => [...text].length

export function parseRiotId(raw: unknown): RiotId {
  const text = typeof raw === "string" ? raw.replace(INVISIBLE, "").trim() : ""
  if (!text) throw new Error(`League of Legends: the Riot ID is missing. ${HOW}`)
  const hash = text.lastIndexOf("#")
  const name = text.slice(0, hash).trim()
  const tag = text.slice(hash + 1).trim()
  if (hash < 0 || name.includes("#") || length(name) < 3 || length(name) > 16 || length(tag) < 3 || length(tag) > 5) {
    throw new Error(
      `League of Legends: "${text.slice(0, 40)}" is not a Riot ID. ${HOW} ` +
        "The name has 3 to 16 characters and the tag 3 to 5."
    )
  }
  return { name, tag }
}

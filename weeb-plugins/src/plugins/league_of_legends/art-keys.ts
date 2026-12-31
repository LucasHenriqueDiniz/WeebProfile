/** The names under which `LeagueOfLegendsData.images` keeps each picture. */

export type ArtKind = "centered" | "loading" | "icon" | "item"

export const artKey = (kind: ArtKind, id: string | number): string => `${kind}:${id}`

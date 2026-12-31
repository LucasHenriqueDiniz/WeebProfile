/** The platforms' names as players know them. */

import { PLATFORM_CLUSTERS, type Platform } from "../types"

export const PLATFORM_NAMES: Record<Platform, string> = {
  br1: "BR",
  na1: "NA",
  la1: "LAN",
  la2: "LAS",
  euw1: "EUW",
  eun1: "EUNE",
  tr1: "TR",
  ru: "RU",
  me1: "ME",
  kr: "KR",
  jp1: "JP",
  oc1: "OCE",
  sg2: "SEA",
  tw2: "TW",
  vn2: "VN",
}

/** The platform a config or the API names, or null ("auto", nothing, or a name unknown here). */
export function toPlatform(value: unknown): Platform | null {
  let name = typeof value === "string" ? value.trim().toLowerCase() : ""
  // Merged into SG2 in 2025; an older config or answer may still name them.
  if (name === "ph2" || name === "th2") name = "sg2"
  return Object.hasOwn(PLATFORM_CLUSTERS, name) ? (name as Platform) : null
}

import { getMockWebsitesData } from "../../websites/services/mock-data"
import type { SceneData } from "../types"

/** A year with a quiet start and a stronger end, so the sea has waves of every size. */
const WEEKS = Array.from({ length: 52 }, (_, i) =>
  Math.round(6 + i * 0.7 + 14 * Math.abs(Math.sin(i * 0.9)) + (i % 11 === 7 ? 34 : 0))
)

export function getMockSceneData(): SceneData {
  return {
    username: "octocat",
    weeks: WEEKS,
    projects: getMockWebsitesData(6).websites,
    languages: [
      { name: "TypeScript", share: 48 },
      { name: "Rust", share: 21 },
      { name: "Python", share: 14 },
      { name: "Go", share: 9 },
      { name: "CSS", share: 5 },
      { name: "Lua", share: 3 },
    ],
  }
}

import { beforeAll, describe, expect, it } from "vitest"
import { PluginManager } from "../manager"
import { type MeasuredCase, wrongHeights } from "../shared/measured-heights"
import { PERSONALITY_DATA } from "./services/personality-data"
import type { Personality16Data, PersonalityType } from "./types"

/**
 * Height of the personality section, for each of the 16 types, against what the browsers draw.
 *
 * Until 11/2026 `calculateHeight` was the ENFJ card measured once plus a 10px buffer,
 * whatever the options: 10px of blank space under every card, 50 with the title hidden, up
 * to 80 with the description off, and the terminal of the P types 20px short in half, where
 * "Extroverted • Intuitive • Feeling • Perceiving" wraps.
 *
 * `MEASURED` is what Chrome 158, Firefox 150 and WebKit 26.4 (Playwright 1.60) drew on
 * 18/11/2026, measured by `pnpm --filter @weeb/svg-generator audit:heights -- --variants
 * --engine=all` (renderPlugins, theme CSS, no terminal header). The variants are the types.
 *
 * Measured again on 23/12/2026, after the default style was redrawn, in Chrome 159 and the same Firefox and WebKit.
 */

type Variant = "mock" | PersonalityType
const VARIANTS = Object.fromEntries([
  ["mock", (m: Personality16Data) => m],
  ...Object.entries(PERSONALITY_DATA).map(([type, data]) => [
    type,
    (m: Personality16Data): Personality16Data => ({ ...m, ...data, type: type as PersonalityType }),
  ]),
]) as Record<Variant, (m: Personality16Data) => Personality16Data>

const MEASURED: Array<MeasuredCase<Variant>> = [
  [["personality"], "default", "half", "mock", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "mock", {}, [174, 174, 174]],
  [["personality"], "default", "full", "mock", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "mock", {}, [154, 154, 154]],
  [["personality"], "default", "half", "mock", { personality_hide_title: true }, [156, 156, 156]],
  [["personality"], "terminal", "half", "mock", { personality_hide_title: true }, [174, 174, 174]],
  [["personality"], "default", "full", "mock", { personality_hide_title: true }, [133, 133, 133]],
  [["personality"], "terminal", "full", "mock", { personality_hide_title: true }, [154, 154, 154]],
  [["personality"], "default", "half", "mock", { personality_show_description: false }, [138, 138, 138]],
  [["personality"], "terminal", "half", "mock", { personality_show_description: false }, [104, 104, 104]],
  [["personality"], "default", "full", "mock", { personality_show_description: false }, [138, 138, 138]],
  [["personality"], "terminal", "full", "mock", { personality_show_description: false }, [104, 104, 104]],
  [["personality"], "default", "half", "mock", { personality_show_link: false }, [166, 166, 166]],
  [["personality"], "terminal", "half", "mock", { personality_show_link: false }, [150, 150, 150]],
  [["personality"], "default", "full", "mock", { personality_show_link: false }, [143, 143, 143]],
  [["personality"], "terminal", "full", "mock", { personality_show_link: false }, [130, 130, 130]],
  [["personality"], "default", "half", "ENFJ", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ENFJ", {}, [174, 174, 174]],
  [["personality"], "default", "full", "ENFJ", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ENFJ", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ENFP", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ENFP", {}, [194, 194, 194]],
  [["personality"], "default", "full", "ENFP", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ENFP", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ENTJ", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ENTJ", {}, [194, 194, 194]],
  [["personality"], "default", "full", "ENTJ", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ENTJ", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ENTP", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ENTP", {}, [194, 194, 194]],
  [["personality"], "default", "full", "ENTP", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ENTP", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ESFJ", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ESFJ", {}, [174, 174, 174]],
  [["personality"], "default", "full", "ESFJ", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ESFJ", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ESFP", {}, [219, 219, 219]],
  [["personality"], "terminal", "half", "ESFP", {}, [214, 214, 214]],
  [["personality"], "default", "full", "ESFP", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ESFP", {}, [174, 174, 174]],
  [["personality"], "default", "half", "ESTJ", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ESTJ", {}, [174, 174, 174]],
  [["personality"], "default", "full", "ESTJ", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ESTJ", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ESTP", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ESTP", {}, [194, 194, 194]],
  [["personality"], "default", "full", "ESTP", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ESTP", {}, [154, 154, 154]],
  [["personality"], "default", "half", "INFJ", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "INFJ", {}, [174, 174, 174]],
  [["personality"], "default", "full", "INFJ", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "INFJ", {}, [154, 154, 154]],
  [["personality"], "default", "half", "INFP", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "INFP", {}, [194, 194, 194]],
  [["personality"], "default", "full", "INFP", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "INFP", {}, [154, 154, 154]],
  [["personality"], "default", "half", "INTJ", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "INTJ", {}, [194, 194, 194]],
  [["personality"], "default", "full", "INTJ", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "INTJ", {}, [154, 154, 154]],
  [["personality"], "default", "half", "INTP", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "INTP", {}, [194, 194, 194]],
  [["personality"], "default", "full", "INTP", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "INTP", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ISFJ", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ISFJ", {}, [174, 174, 174]],
  [["personality"], "default", "full", "ISFJ", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ISFJ", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ISFP", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ISFP", {}, [194, 194, 194]],
  [["personality"], "default", "full", "ISFP", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ISFP", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ISTJ", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ISTJ", {}, [174, 174, 174]],
  [["personality"], "default", "full", "ISTJ", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ISTJ", {}, [154, 154, 154]],
  [["personality"], "default", "half", "ISTP", {}, [196, 196, 196]],
  [["personality"], "terminal", "half", "ISTP", {}, [194, 194, 194]],
  [["personality"], "default", "full", "ISTP", {}, [173, 173, 173]],
  [["personality"], "terminal", "full", "ISTP", {}, [154, 154, 154]],
]

const plugin = PluginManager.getInstance().get("16personalities")!
let mock: Personality16Data

beforeAll(async () => {
  mock = (await plugin.fetchData({ ...plugin.config, sections: ["personality"] } as never, true)) as never
})

describe("16personalities height", () => {
  it("covers what Chrome, Firefox and WebKit draw for every type, at most 2px over", () => {
    expect(wrongHeights(plugin, mock, VARIANTS, MEASURED)).toEqual([])
  })
})

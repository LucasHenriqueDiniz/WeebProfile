import { describe, expect, it } from "vitest"
import { drawCustom, drawingUse } from "../shared/custom"
import { chosenDrawing } from "../shared/custom/source"
import { myAnimeListCustom } from "./custom"
import { myanimelistPluginMetadata } from "./plugin.metadata"
import { getMockMyAnimeListData } from "./services/mock-data"
import type { MyAnimeListConfig, MyAnimeListData } from "./types"

const config = (extra: Partial<MyAnimeListConfig> & Record<string, unknown> = {}): MyAnimeListConfig => ({
  enabled: true,
  sections: ["custom"],
  username: "someone",
  ...extra,
})

const values = (data: Partial<MyAnimeListData>, extra: Record<string, unknown> = {}) =>
  myAnimeListCustom.values(config(extra), data as MyAnimeListData)

const fetched = (svg: string, extra: Record<string, unknown> = {}) =>
  myAnimeListCustom.fetchConfig(config({ sections: [], ...extra }), drawingUse(svg, {}, myAnimeListCustom.items))

describe("MyAnimeList drawing values", () => {
  it("has every variable with the mock data", () => {
    const mock = getMockMyAnimeListData()
    const all = values(mock)
    const { anime, manga } = mock.statistics
    expect(all).toMatchObject({
      name: "someone",
      anime_completed: anime.completed,
      anime_watching: anime.watching,
      anime_planned: anime.plan_to_watch,
      episodes: anime.episodes_watched,
      days_watched: anime.days_watched,
      anime_score: anime.mean_score,
      manga_completed: manga.completed,
      manga_reading: manga.reading,
      chapters: manga.chapters_read,
      volumes: manga.volumes_read,
      manga_score: manga.mean_score,
    })
    const [favorite] = mock.favorites_full.anime
    expect((all.favorites as unknown[])[0]).toEqual({
      title: favorite!.title,
      cover: favorite!.image,
      // The mock writes 0 for an unknown year
      year: favorite!.start_year ? String(favorite!.start_year) : undefined,
      score: favorite!.score,
      episodes: favorite!.episodes,
    })
    const [book] = mock.favorites_full.manga
    expect((all.manga_favorites as unknown[])[0]).toEqual({
      title: book!.title,
      cover: book!.image,
      year: book!.start_year ? String(book!.start_year) : undefined,
      score: book!.score,
      chapters: book!.chapters,
    })
    const [character] = mock.favorites.characters
    expect((all.characters as unknown[])[0]).toEqual({ name: character!.name, image: character!.image })
    const [person] = mock.favorites.people
    expect((all.people as unknown[])[0]).toEqual({ name: person!.name, image: person!.image })
    const [update] = mock.last_updated.anime
    expect((all.last as unknown[])[0]).toEqual({
      title: update!.title,
      cover: update!.image,
      status: update!.status,
      seen: update!.episodes_seen,
      total: update!.episodes_total,
    })
  })

  it("takes the year from a title's page when the list does not say it", () => {
    const anime = [{ title: "A", image: null, start_year: null, year: 2009 }]
    expect((values({ favorites_full: { anime } } as never).favorites as { year?: string }[])[0]!.year).toBe("2009")
  })

  it("gives at most 10 of a list, whatever the card shows", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ mal_id: i, name: `c${i}`, image: null }))
    expect(values({ favorites: { characters: many } } as never).characters).toHaveLength(10)
  })

  it("keeps a list item's own name over the person's, known or not", () => {
    const drawing = drawCustom({
      text: '<svg viewBox="0 0 10 5">{{#characters}}<g id="by{{name}}"/>{{/characters}}</svg>',
      values: values({ favorites: { characters: [{ name: undefined, image: null }] } } as never),
      scope: "c_x",
      width: 415,
    })
    expect(drawing.svg).toContain('<g id="c_x__by"/>')
  })

  it.each([{}, { statistics: {} }, { favorites: {}, favorites_full: {}, last_updated: {} }])(
    "takes partial data (%j)",
    (data) => {
      const { name, ...rest } = values(data as never)
      expect(name).toBe("someone")
      for (const value of Object.values(rest)) expect(value).toBeUndefined()
    }
  )

  it("never holds a secret", () => {
    const all = values(getMockMyAnimeListData(), {
      pat: "SECRET1",
      apiKey: "SECRET2",
      steamId: "SECRET3",
      essential: { token: "SECRET4" },
      nonEssential: { token: "SECRET5" },
    })
    expect(JSON.stringify(all)).not.toContain("SECRET")
  })
})

describe("MyAnimeList drawing lists", () => {
  it("have the fields they are said to have", () => {
    const lists = Object.entries(values(getMockMyAnimeListData())).filter(([, value]) => Array.isArray(value))
    expect(Object.fromEntries(lists.map(([name, items]) => [name, Object.keys((items as object[])[0]!)]))).toEqual(
      myAnimeListCustom.items
    )
  })
})

describe("MyAnimeList drawing designs", () => {
  it("are the ones the metadata offers", () => {
    const section = myanimelistPluginMetadata.sections.find((each) => each.id === "custom")!
    const option = section.configOptions![0] as { defaultValue: string; options: { value: string }[] }
    const ids = myAnimeListCustom.designs.map((each) => each.id)
    expect(option.options.map((each) => each.value)).toEqual([...ids, "own"])
    expect(option.defaultValue).toBe(ids[0])
  })

  it.each(myAnimeListCustom.designs.flatMap((design) => [[design.id, "half"] as const, [design.id, "full"] as const]))(
    "%s draws every variable it writes (%s)",
    (custom_design, size) => {
      const { text, fields } = chosenDrawing({ custom_design }, myAnimeListCustom.designs, size)
      const drawing = drawCustom({
        text,
        fields,
        values: values(getMockMyAnimeListData()),
        scope: "c_myanimelist",
        width: size === "full" ? 830 : 415,
      })
      expect(drawing.missing).toEqual([])
    }
  )
})

describe("MyAnimeList drawing fetch", () => {
  it.each([
    ["{{name}}", []],
    ["{{anime_completed}}", ["statistics"]],
    ["{{manga_score}}", ["statistics"]],
    ["{{#last}}{{/last}}", ["last_activity"]],
    ["{{#characters}}{{/characters}}", ["character_favorites"]],
    ["{{people.1.name}}", ["people_favorites"]],
    ["{{#manga_favorites}}{{/manga_favorites}}", ["manga_favorites"]],
  ])("asks for what %s reads", (svg, sections) => {
    expect(fetched(svg).sections).toEqual(sections)
  })

  it("asks for as many favorites as it draws, at most 10", () => {
    expect(fetched("{{#favorites 7}}{{/favorites}}").anime_favorites_max).toBe(7)
    expect(fetched("{{#favorites}}{{/favorites}}").anime_favorites_max).toBe(10)
    expect(fetched("{{#characters 30}}{{/characters}}").character_favorites_max).toBe(10)
    expect(fetched("{{favorites.3.title}}").anime_favorites_max).toBe(3)
    // Not the card's: the card does not show the section
    expect(fetched("{{#people 2}}{{/people}}", { people_favorites_max: 20 }).people_favorites_max).toBe(2)
  })

  it("keeps the card's limit when the card shows the section and it is larger", () => {
    const shown = { sections: ["anime_favorites"] }
    const svg = "{{#favorites 3}}{{/favorites}}"
    expect(fetched(svg, { ...shown, anime_favorites_max: 20 }).anime_favorites_max).toBe(20)
    expect(fetched(svg, { ...shown, anime_favorites_max: 1 }).anime_favorites_max).toBe(3)
    expect(fetched(svg, { ...shown, favorites_max: 8 }).anime_favorites_max).toBe(8)
    expect(fetched(svg, shown).anime_favorites_max).toBe(5)
    expect(fetched(svg, shown).sections).toEqual(["anime_favorites"])
  })

  it("reads the title pages only for what only they say", () => {
    const plain = "{{#favorites}}{{title}}{{/favorites}}{{#manga_favorites}}{{cover}}{{/manga_favorites}}"
    expect(fetched(plain)).toMatchObject({
      anime_favorites_list_style: "simple",
      manga_favorites_list_style: "simple",
    })
    for (const name of ["score", "episodes"]) {
      expect(fetched(`{{#favorites}}{{${name}}}{{/favorites}}`).anime_favorites_list_style).toBe("detailed")
    }
    for (const name of ["score", "chapters"]) {
      expect(fetched(`{{manga_favorites.1.${name}}}`).manga_favorites_list_style).toBe("detailed")
    }
  })

  it("does not read them for a total of the same name, nor those of the other list", () => {
    expect(fetched("{{episodes}}{{#favorites}}{{title}}{{/favorites}}").anime_favorites_list_style).toBe("simple")
    const both = "{{#favorites}}{{title}}{{/favorites}}{{#manga_favorites}}{{score}}{{/manga_favorites}}"
    expect(fetched(both)).toMatchObject({
      anime_favorites_list_style: "simple",
      manga_favorites_list_style: "detailed",
    })
  })

  it("leaves the style of a list the card shows, unless the drawing needs its pages", () => {
    const shown = { sections: ["anime_favorites"], anime_favorites_list_style: "compact" }
    expect(fetched("{{#favorites}}{{title}}{{/favorites}}", shown).anime_favorites_list_style).toBe("compact")
    expect(fetched("{{#favorites}}{{score}}{{/favorites}}", shown).anime_favorites_list_style).toBe("detailed")
  })

  it("takes the best of the lists for favorites that are refused, unless the card shows its own", () => {
    const svg = "{{#favorites}}{{title}}{{/favorites}}"
    expect(fetched(svg).favorites_or_best).toBe(true)
    expect(fetched(svg, { sections: ["statistics"] }).favorites_or_best).toBe(true)
    expect(fetched(svg, { sections: ["people_favorites"] })).not.toHaveProperty("favorites_or_best")
    expect(fetched("{{anime_score}}")).not.toHaveProperty("favorites_or_best")
  })

  it("does not touch a list the drawing does not use", () => {
    const out = fetched("{{anime_score}}", { sections: ["anime_favorites"] })
    expect(out).not.toHaveProperty("anime_favorites_max")
    expect(out).not.toHaveProperty("anime_favorites_list_style")
  })
})

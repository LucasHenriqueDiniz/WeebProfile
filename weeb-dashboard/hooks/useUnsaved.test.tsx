// @vitest-environment jsdom
import { act, useEffect, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  cardSaved,
  NEW_PROFILE,
  NEW_REPOSITORY,
  PROFILE_EDITOR,
  REPOSITORY_EDITOR,
  UNSAVED_KEY,
  unsavedCard,
} from "@/lib/unsaved"
import { useRepositoryWizardStore } from "@/stores/repository-wizard-store"
import { useWizardStore } from "@/stores/wizard-store"
import { useUnsaved } from "./useUnsaved"

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }))
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }))
vi.mock("@/i18n/use-translations", () => ({ useTranslations: () => (key: string) => key }))

const profile = () => useWizardStore.getState()
const repository = () => useRepositoryWizardStore.getState()

/** As the server has it: GitHub on the card, in the default style. */
function loadCard(id: string) {
  profile().resetForEdit(id)
  profile().setPluginConfig("github", { enabled: true, sections: ["profile"], username: "sora" })
  profile().reorderPlugins(["github"])
}

let root: Root | null = null
let editor: ReturnType<typeof useUnsaved>

/** An editor's page: it puts the card in the store, and only then is it open. */
async function open(id: string, load: () => void, which = PROFILE_EDITOR, offer = true) {
  function Page() {
    const [ready, setReady] = useState(false)
    useEffect(() => {
      load()
      setReady(true)
    }, [])
    editor = useUnsaved(id, ready ? which : null, { offer })
    return null
  }
  root = createRoot(document.createElement("div"))
  await act(async () => root!.render(<Page />))
}
async function leave() {
  await act(async () => root?.unmount())
  root = null
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  localStorage.clear()
  toast.mockClear()
})
afterEach(async () => {
  await leave()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("a saved card", () => {
  const load = () => loadCard("svg_1")

  it("leaves nothing and says nothing when it was only looked at, or changed back", async () => {
    await open("svg_1", load)
    profile().setBasicInfo("Another name", "another-name")
    profile().setTheme("ocean")
    profile().setTheme("default")
    await leave()
    expect(toast).not.toHaveBeenCalled()
    expect(localStorage.getItem(UNSAVED_KEY)).toBeNull()
  })

  it("offers what was changed and not saved, and brings all of it back", async () => {
    await open("svg_1", load)
    profile().setStyle("terminal")
    profile().togglePlugin("github")
    profile().togglePlugin("steam")
    profile().setPluginSections("steam", ["statistics"])
    const changed = PROFILE_EDITOR.card()
    await leave()
    expect(toast).toHaveBeenCalledWith({ title: "kept.title", description: "kept.saved" })

    await open("svg_1", load)
    expect(editor.offered).toBe(true)
    expect(profile().style).toBe("default")
    await act(async () => editor.resume())
    expect(editor.offered).toBe(false)
    expect(editor.round).toBe(1)
    expect(PROFILE_EDITOR.card()).toEqual(changed)
    expect(profile().editingSvgId).toBe("svg_1")

    // Still not saved: it is there the next time too.
    await leave()
    await open("svg_1", load)
    expect(editor.offered).toBe(true)
  })

  it("forgets it when the person prefers the saved card, or saves", async () => {
    await open("svg_1", load)
    profile().setStyle("terminal")
    await leave()
    await open("svg_1", load)
    await act(async () => editor.discard())
    expect(unsavedCard("svg_1")).toBeNull()
    expect(profile().style).toBe("default")

    toast.mockClear()
    profile().setTheme("ocean")
    cardSaved("svg_1")
    await leave()
    expect(toast).not.toHaveBeenCalled()
    expect(unsavedCard("svg_1")).toBeNull()
  })

  it("goes on being followed after a save, from what was saved", async () => {
    await open("svg_1", load)
    profile().setTheme("ocean")
    cardSaved("svg_1")
    profile().setStyle("terminal")
    expect(unsavedCard("svg_1")).toMatchObject({ theme: "ocean", style: "terminal" })
    profile().setStyle("default")
    expect(unsavedCard("svg_1")).toBeNull()
  })

  it("is not offered in another card, nor after a month", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    await open("svg_1", load)
    profile().setStyle("terminal")
    await leave()
    await open("svg_2", () => loadCard("svg_2"))
    expect(editor.offered).toBe(false)
    await leave()
    vi.setSystemTime(Date.now() + 31 * 24 * 60 * 60 * 1000)
    await open("svg_1", load)
    expect(editor.offered).toBe(false)
  })
})

describe("the room in the browser", () => {
  const withCss = (id: string, size: number) => async () => {
    await open(id, () => loadCard(id))
    profile().setCustomCss("x".repeat(size))
    await leave()
  }

  it("makes the oldest card leave for the one that was just changed", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    for (const id of ["svg_1", "svg_2", "svg_3"]) {
      await withCss(id, 800_000)()
      vi.setSystemTime(Date.now() + 1000)
    }
    expect(["svg_1", "svg_2", "svg_3"].map((id) => unsavedCard(id) !== null)).toEqual([false, true, true])
    expect(toast).toHaveBeenCalledTimes(3)
  })

  it("does not say it was kept when it does not fit, or the storage is blocked", async () => {
    await withCss("svg_1", 2_100_000)()
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation((key) => {
      if (key === UNSAVED_KEY) throw new Error("QuotaExceededError")
    })
    await withCss("svg_2", 10)()
    blocked.mockRestore()
    expect(toast).not.toHaveBeenCalled()
    expect(localStorage.getItem(UNSAVED_KEY)).toBeNull()
  })
})

describe("a new card", () => {
  it("survives another card being opened in the same editor", async () => {
    await open(NEW_PROFILE, () => profile().reset())
    profile().togglePlugin("github")
    await leave()
    expect(toast).toHaveBeenCalledWith({ title: "kept.title", description: "kept.new" })
    await open("svg_1", () => loadCard("svg_1"))
    await leave()

    await open(NEW_PROFILE, () => profile().reset())
    await act(async () => editor.resume())
    expect(profile().pluginsOrder).toEqual(["github"])
    expect(profile().editingSvgId).toBeNull()
  })

  it("stays when a template is only looked at", async () => {
    await open(NEW_PROFILE, () => profile().reset())
    profile().togglePlugin("github")
    await leave()
    toast.mockClear()

    await open(NEW_PROFILE, () => profile().startWith(["steam"]), PROFILE_EDITOR, false)
    expect(editor.offered).toBe(false)
    profile().setBasicInfo("Another name", "another-name")
    await leave()
    expect(toast).not.toHaveBeenCalled()
    expect(unsavedCard(NEW_PROFILE)).toMatchObject({ pluginsOrder: ["github"] })
  })

  it("is not kept once created, when its editor is emptied", async () => {
    await open(NEW_PROFILE, () => profile().startWith(["github"]))
    profile().setTheme("ocean")
    toast.mockClear()
    cardSaved(NEW_PROFILE)
    profile().reset()
    await leave()
    expect(toast).not.toHaveBeenCalled()
    expect(localStorage.getItem(UNSAVED_KEY)).toBeNull()
  })

  it("of a repository is offered too, and starts clean when it is refused", async () => {
    await open(NEW_REPOSITORY, () => repository().reset(), REPOSITORY_EDITOR)
    repository().setOwnerRepo("sora", "weeb")
    repository().setSectionConfig("banner", { banner_title: "Mine" })
    await leave()

    await open(NEW_REPOSITORY, () => repository().reset(), REPOSITORY_EDITOR)
    expect(repository().owner).toBe("")
    await act(async () => editor.resume())
    expect(repository()).toMatchObject({
      owner: "sora",
      repo: "weeb",
      sectionConfigs: { banner: { banner_title: "Mine" } },
    })
    await leave()

    await open(NEW_REPOSITORY, () => repository().reset(), REPOSITORY_EDITOR)
    await act(async () => editor.discard())
    expect(repository().owner).toBe("")
    expect(unsavedCard(NEW_REPOSITORY)).toBeNull()
  })
})

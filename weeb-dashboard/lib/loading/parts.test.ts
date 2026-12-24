import { expect, it } from "vitest"
import { hasPartOnTheWay, partOnTheWay } from "./parts"

it("a part is on the way until its code arrives or fails, and its own failure still finds it there", async () => {
  expect(hasPartOnTheWay()).toBe(false)
  let arrive!: () => void
  partOnTheWay(new Promise<void>((resolve) => (arrive = resolve)))
  let atFailure: boolean | undefined
  // As Vite does: the event goes out while the import is failing.
  const failing = Promise.reject(new Error("Failed to fetch")).catch((error) => {
    atFailure = hasPartOnTheWay()
    throw error
  })
  partOnTheWay(failing)
  await failing.catch(() => undefined)
  expect(atFailure).toBe(true)
  expect(hasPartOnTheWay()).toBe(true)
  arrive()
  await new Promise((resolve) => setTimeout(resolve))
  expect(hasPartOnTheWay()).toBe(false)
})

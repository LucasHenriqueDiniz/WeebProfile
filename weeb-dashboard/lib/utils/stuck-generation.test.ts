import { afterEach, expect, it, vi } from "vitest"
import { generationStuckAt } from "./stuck-generation"

afterEach(() => void vi.unstubAllEnvs())

it.each(["2026-12-22T10:00:00.000Z", "2026-12-22 10:00:00", "2026-12-22T07:00:00-03:00"])(
  "is 30 minutes after %s, in any time zone",
  (updatedAt) => {
    vi.stubEnv("TZ", "America/Sao_Paulo")
    expect(new Date(generationStuckAt(updatedAt)).toISOString()).toBe("2026-12-22T10:30:00.000Z")
  }
)

"use client"

import { lazy, Suspense } from "react"
import { HeroSwitch } from "@/components/demo/HeroSwitch"
import { heroVersion } from "@/lib/demo/hero-version"
import { HeroReadme } from "./hero/HeroReadme"

// The other version the owner is choosing from, on preview deploys only. Whichever is not
// chosen goes away, and this file with it.
const HeroAlbum = __DEMO__
  ? lazy(() => import("./hero/HeroAlbum").then((module) => ({ default: module.HeroAlbum })))
  : null

export function LandingHero() {
  if (!__DEMO__ || !HeroAlbum) return <HeroReadme />
  return (
    <>
      {heroVersion() === "b" ? (
        <Suspense fallback={<section id="top" className="desk min-h-svh border-b-2 border-foreground" />}>
          <HeroAlbum />
        </Suspense>
      ) : (
        <HeroReadme />
      )}
      <HeroSwitch />
    </>
  )
}

import { segment, SEGMENTED } from "@/components/landing/sticker"
import { heroVersion } from "@/lib/demo/hero-version"

/** Goes from one version of the hero to the other, on preview deploys only. Portuguese alone, as DemoTag. */
export function HeroSwitch() {
  const current = heroVersion()
  return (
    <div
      id="hero-switch"
      className={`${SEGMENTED} fixed bottom-2 right-2 z-[60]`}
      role="group"
      aria-label="Versão do topo"
    >
      {(["a", "b"] as const).map((version) => (
        <a
          key={version}
          href={`/?topo=${version}&demo=off`}
          aria-current={version === current ? "true" : undefined}
          className={segment(version === current)}
        >
          Topo {version.toUpperCase()}
        </a>
      ))}
    </div>
  )
}

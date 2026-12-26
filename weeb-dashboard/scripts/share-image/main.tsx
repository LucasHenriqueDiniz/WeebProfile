/**
 * The picture a link to the site shows, 1200x630, drawn with the site's own pieces: its cards with
 * their example data, its stickers and its type. Not part of the site: scripts/build-share-images.mjs
 * opens it and takes the photo. `?template=<what the API says of one>` draws that template's.
 */
import { useEffect, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { WallCard } from "@/components/auth/CardWall"
import { Marker } from "@/components/landing/SectionHeading"
import { LogoTag } from "@/components/layout/Logo"
import { TemplatePreview } from "@/components/templates/TemplatePreview"
import { loadWallCards, type OnWall, type WallCards } from "@/lib/landing/wall"
import { mapApiToTemplate } from "@/lib/template-mapper"
import "@/src/globals.css"

// Tailwind does not read this folder, so what the site does not use already is written as a style.
const INK = "4px solid hsl(var(--line))"
const ZOOM = 1.05
const COLUMNS: { top: number; cards: OnWall[] }[] = [
  { top: 20, cards: ["myanimelist", "github", "duolingo"] },
  { top: -42, cards: ["listenbrainz", "steam", "codeforces"] },
]

/** The desk, with the name and the words on the left. Everything is twice its size on the site. */
function Picture({ title, text, children }: { title: ReactNode; text?: string; children: ReactNode }) {
  return (
    <div className="desk relative overflow-hidden" style={{ width: 1200, height: 630 }}>
      <div className="absolute" style={{ left: 28, top: 20, width: 240, zoom: 2 }}>
        <div className="flex">
          <LogoTag />
        </div>
        <h1 className="font-display" style={{ fontSize: 36, lineHeight: 1.22, marginTop: 14 }}>
          {title}
        </h1>
        {text && (
          <p className="font-bold" style={{ fontSize: 15, lineHeight: 1.4, marginTop: 12 }}>
            {text}
          </p>
        )}
      </div>
      {children}
    </div>
  )
}

function Site() {
  const [cards, setCards] = useState<WallCards | null>(null)
  useEffect(() => void loadWallCards().then(setCards), [])
  return (
    <Picture
      title={
        <>
          Live cards for your{" "}
          <span className="inline-block" style={{ paddingTop: 4 }}>
            <Marker>README</Marker>
          </span>
        </>
      }
    >
      <img src="/sora/sora_main.webp" alt="" className="absolute" style={{ left: 56, top: 466, width: 220 }} />
      <p
        className="absolute bg-card font-extrabold"
        style={{
          left: 280,
          top: 500,
          width: 222,
          padding: "10px 20px",
          border: INK,
          borderRadius: "24px 24px 24px 6px",
          fontSize: 26,
          lineHeight: 1.25,
        }}
      >
        They update themselves!
      </p>
      {COLUMNS.map(({ top, cards: ids }, column) => (
        <ul
          key={column}
          className="absolute flex flex-col"
          style={{ left: (532 + column * 334) / ZOOM, top, gap: 18, zoom: ZOOM }}
        >
          {ids.map((id) => (
            <WallCard key={id} id={id} size={300} card={cards?.[id]} />
          ))}
        </ul>
      ))}
    </Picture>
  )
}

function OneTemplate({ from }: { from: string }) {
  const template = mapApiToTemplate(JSON.parse(from))
  const full = template.size === "full"
  return (
    <Picture title={template.name} text={template.description}>
      {/* In the middle of the height, or from the top down when it is taller than the picture. */}
      <div className="absolute flex" style={{ right: 28, top: 0, height: 630, padding: "36px 0" }}>
        <div
          className="bg-paper"
          style={{
            margin: "auto 0",
            width: full ? 610 : 457,
            zoom: full ? 1 : 1.15,
            padding: 17,
            border: INK,
            borderRadius: 24,
            boxShadow: "0 7px 0 0 hsl(var(--ledge))",
          }}
        >
          <TemplatePreview template={template} />
        </div>
      </div>
    </Picture>
  )
}

const template = new URLSearchParams(location.search).get("template")
createRoot(document.getElementById("root")!).render(template ? <OneTemplate from={template} /> : <Site />)

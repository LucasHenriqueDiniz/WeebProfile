import type { ReactNode } from "react"
import { contentContainer } from "@/components/layout/page-width"
import { TopBar } from "@/components/layout/TopBar"
import { LogoTag } from "@/components/layout/Logo"
import { STICKER } from "@/components/landing/sticker"
import { TemplatePackShape } from "@/components/landing/template-pack-shape"
import { barOf, type Shape } from "@/lib/loading/shape"
import { cn } from "@/lib/utils"

/** A line, a button or a picture that is not there yet. Ink at a tenth: it reads on any surface. */
const B = "rounded-lg bg-foreground/10"
const BUTTON = "rounded-xl bg-foreground/10"
const PINK = "border-2 border-foreground/25 bg-primary/45"

function Lines({ widths, className, gap = "space-y-3" }: { widths: string[]; className?: string; gap?: string }) {
  return (
    <div className={gap}>
      {widths.map((width, index) => (
        <div key={index} className={cn(B, "h-4", width, className)} />
      ))}
    </div>
  )
}

function Home() {
  return (
    <div className="desk h-full">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-3 px-5 pt-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_640px] lg:pt-[10px]">
        <div className="lg:pt-[76px]">
          <div className="space-y-2 pt-1 sm:space-y-3">
            {["w-11/12", "w-full", "w-3/5"].map((width) => (
              <div key={width} className={cn(B, "h-6 sm:h-10", width)} />
            ))}
          </div>
          <div className="mt-5">
            <Lines widths={["w-full", "w-11/12", "w-2/3"]} />
          </div>
          <div className={cn(PINK, "mt-6 h-12 w-56 rounded-2xl sm:h-14")} />
        </div>
        <div>
          <div className="flex h-[76px] items-end justify-end gap-2 lg:h-[88px]">
            <div className="mb-3 h-11 w-52 rounded-2xl rounded-br-sm border-2 border-foreground bg-card lg:mb-5" />
          </div>
          <div className={cn(STICKER, "h-[420px] overflow-hidden lg:h-[566px]")}>
            <div className="grid grid-cols-3 divide-x-2 divide-foreground border-b-2 border-foreground">
              {["bg-cyan-300", "", ""].map((tone, index) => (
                <div key={index} className={cn("flex h-[62px] items-center justify-center lg:h-[50px]", tone)}>
                  <div className={cn(B, "h-4 w-3/5")} />
                </div>
              ))}
            </div>
            <div className="desk-soft h-full p-5">
              <div className="mx-auto mt-10 max-w-[320px] space-y-4 rounded-2xl bg-card p-6 lg:mt-24">
                <Lines widths={["w-3/5", "w-4/5"]} />
                <div className={cn(BUTTON, "h-11")} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Plugins() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 md:pt-12">
      <div className={cn(B, "h-9 w-4/5 max-w-[560px] md:h-[52px]")} />
      <div className="mt-4 max-w-[560px]">
        <Lines widths={["w-full", "w-1/2"]} />
      </div>
      <div className="mt-8 grid items-start gap-x-8 gap-y-4 md:mt-10 lg:grid-cols-[264px_minmax(0,1fr)]">
        <div className={cn(STICKER, "h-14 rounded-2xl p-3 lg:h-[560px] lg:rounded-[20px]")}>
          <div className={cn(BUTTON, "hidden h-11 lg:block")} />
          <div className="mt-5 hidden space-y-5 lg:block">
            <Lines gap="space-y-5" widths={["w-2/5", "w-4/5", "w-3/5", "w-3/4", "w-1/2", "w-4/5", "w-2/3", "w-3/5"]} />
          </div>
        </div>
        <div className="rounded-[24px] border-2 border-foreground bg-muted p-4 sm:p-6">
          <div className="flex items-center gap-5">
            <div className={cn(BUTTON, "h-14 w-14 rounded-2xl")} />
            <div className="flex-1 space-y-3">
              <div className={cn(B, "h-8 w-44")} />
              <div className={cn(B, "h-4 w-56 max-w-full")} />
            </div>
            <div className={cn(PINK, "hidden h-12 w-56 rounded-2xl sm:block")} />
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-52 rounded-2xl border-2 border-foreground/25 bg-card" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Templates() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 md:pt-12">
      <div className={cn(B, "h-9 w-4/5 max-w-[520px] md:h-[52px]")} />
      <div className="mt-4 max-w-[640px]">
        <Lines widths={["w-full", "w-1/2"]} />
      </div>
      <div className="mt-6 grid gap-x-8 gap-y-20 pt-11 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index}>
            <TemplatePackShape />
          </div>
        ))}
      </div>
    </div>
  )
}

function Template() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 md:pt-12">
      <div className="pl-9">
        <div className={cn(B, "h-9 w-4/5 max-w-[420px] md:h-12")} />
        <div className={cn(B, "mt-3 h-4 max-w-[600px]")} />
      </div>
      <div className="mt-7 grid items-start gap-5 md:mt-9 lg:grid-cols-[minmax(0,467px)_minmax(0,1fr)] lg:gap-6">
        <div className={cn(STICKER, "p-5 lg:col-start-2 lg:row-start-1")}>
          <div className="flex gap-3">
            <div className={cn(PINK, "h-12 flex-1 rounded-2xl")} />
            <div className={cn(BUTTON, "h-12 w-12 rounded-2xl")} />
          </div>
          <div className={cn(B, "mt-4 h-4 w-3/5")} />
          <div className="mt-10 space-y-5">
            {[0, 1].map((index) => (
              <div key={index} className="flex items-center gap-3">
                <div className={cn(BUTTON, "h-10 w-10")} />
                <div className="flex-1">
                  <Lines gap="space-y-2" widths={["w-1/3", "w-3/5"]} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Readme className="lg:col-start-1 lg:row-start-1" />
      </div>
    </div>
  )
}

/** A card of a list: its picture, its name, what is on it and its buttons. */
function CardShape({ mat }: { mat: string }) {
  return (
    <div className={cn(STICKER, "overflow-hidden")}>
      <div className={cn("bg-secondary/40", mat)} />
      <div className="px-5 pb-4 pt-5">
        <div className={cn(B, "h-5 w-2/5")} />
        <div className="mt-3.5">
          <Lines gap="space-y-2" widths={["w-full", "w-3/5"]} className="h-3.5" />
        </div>
        <div className={cn(BUTTON, "mt-5 h-[60px]")} />
      </div>
    </div>
  )
}

function Panel({ children, width }: { children: ReactNode; width?: "pair" }) {
  return <div className={cn(contentContainer(width ?? "app"), "pt-5 md:pt-9")}>{children}</div>
}

function Cards({ count }: { count: number }) {
  return (
    <Panel>
      <div className={cn(B, "h-8 w-52 md:h-11 md:w-64")} />
      <div className={cn(B, "mt-2 h-5 w-44")} />
      <div className="grid gap-6 pt-6 sm:grid-cols-2 md:pt-8 xl:grid-cols-3">
        {Array.from({ length: Math.min(count || 3, 6) }, (_, index) => (
          <CardShape key={index} mat="h-[250px]" />
        ))}
      </div>
    </Panel>
  )
}

function FirstCardShape() {
  return (
    <div className={cn(contentContainer(), "py-6 md:py-8")}>
      <div className="mx-auto grid max-w-[1080px] items-center gap-x-16 gap-y-8 lg:min-h-[min(calc(100svh-150px),640px)] lg:grid-cols-[minmax(0,1fr)_400px]">
        <div>
          <div className="space-y-3">
            <div className={cn(B, "h-9 w-full md:h-12")} />
            <div className={cn(B, "h-9 w-3/5 md:h-12")} />
          </div>
          <div className="mt-5 max-w-[460px]">
            <Lines widths={["w-full", "w-3/4"]} />
          </div>
          <div className={cn(PINK, "mt-7 h-14 w-full rounded-2xl sm:w-72")} />
        </div>
        <div className="mx-auto w-full max-w-[400px] pt-[96px]">
          <Readme />
        </div>
      </div>
    </div>
  )
}

/** A README with a card in it that is still to come, or Sora while it is being drawn. */
function Readme({ className, story }: { className?: string; story?: ReactNode }) {
  return (
    <div className={cn("overflow-hidden rounded-[20px] border-2 border-foreground bg-card", className)}>
      <div className="flex h-12 items-center border-b-2 border-foreground px-4">
        <div className={cn(B, "h-4 w-24")} />
      </div>
      <div className="bg-paper p-3 md:p-6">
        {story ?? (
          <div className="mx-auto max-w-[415px] space-y-4 py-1">
            <div className="flex items-center gap-3">
              <div className={cn(B, "h-12 w-12 rounded-full")} />
              <Lines gap="space-y-2" widths={["w-32", "w-24"]} />
            </div>
            <Lines
              gap="space-y-4"
              widths={["w-full", "w-11/12", "w-4/5", "w-full", "w-3/4", "w-5/6", "w-2/3", "w-4/5"]}
            />
          </div>
        )}
      </div>
    </div>
  )
}

function Card({ story }: { story?: ReactNode }) {
  return (
    <Panel>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="space-y-2.5 pl-9">
          <div className={cn(B, "h-8 w-60 md:h-10 md:w-[420px]")} />
          <div className={cn(B, "h-5 w-36")} />
        </div>
        <div className="flex gap-2">
          <div className={cn(BUTTON, "h-11 w-24")} />
          <div className={cn(BUTTON, "h-11 w-12 sm:w-32")} />
        </div>
      </div>
      <div className="grid items-start gap-5 py-6 md:py-8 lg:grid-cols-[minmax(0,467px)_minmax(0,1fr)] lg:gap-6">
        <div className={cn(STICKER, "p-5 lg:col-start-2 lg:row-start-1", story && "max-lg:hidden")}>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex-1 basis-[260px] space-y-3">
              <div className={cn(B, "h-6 w-3/4")} />
              <div className={cn(B, "h-4 w-full")} />
            </div>
            <div className={cn(BUTTON, "h-12 flex-1 basis-[210px] rounded-2xl")} />
          </div>
          <div className={cn(BUTTON, "mt-5 h-24")} />
        </div>
        <Readme className="lg:col-start-1 lg:row-start-1" story={story} />
      </div>
    </Panel>
  )
}

function SettingsShape() {
  return (
    <Panel width="pair">
      <div className={cn(B, "h-8 w-52 md:h-11 md:w-72")} />
      <div className="grid items-start gap-6 py-6 md:py-8 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div className="grid gap-6">
          <div className={cn(STICKER, "p-5")}>
            <div className="flex items-center gap-4">
              <div className={cn(B, "h-[72px] w-[72px] rounded-full")} />
              <div className="flex-1 space-y-3">
                <div className={cn(B, "h-5 w-3/5")} />
                <div className={cn(B, "h-4 w-4/5")} />
              </div>
            </div>
            <div className={cn(BUTTON, "mt-16 h-11")} />
          </div>
          <div className={cn(STICKER, "h-[170px] p-5")}>
            <Lines widths={["w-2/5", "w-full", "w-full"]} gap="space-y-8" />
          </div>
        </div>
        <div className={cn(STICKER, "space-y-8 p-5")}>
          <Lines widths={["w-1/3", "w-4/5"]} />
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex items-center gap-4">
              <div className={cn(BUTTON, "h-11 w-11")} />
              <div className="flex-1">
                <Lines gap="space-y-2" widths={["w-2/5", "w-3/5"]} className="h-3.5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  )
}

function Editor() {
  return (
    <div className="grid h-full min-h-0 grid-rows-[300px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_340px] md:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_475px] xl:grid-cols-[264px_minmax(0,1fr)_475px] 2xl:grid-cols-[264px_minmax(0,1fr)_min(100vw-904px,890px)]">
      <div className="hidden border-r-2 border-foreground bg-card xl:block">
        <div className="flex h-[52px] items-center border-b-2 border-foreground px-4">
          <div className={cn(B, "h-5 w-24")} />
        </div>
        <div className="space-y-3 p-3">
          {[0, 1].map((index) => (
            <div key={index} className="h-24 rounded-2xl border-2 border-foreground/25" />
          ))}
        </div>
      </div>
      <div className="desk-soft flex flex-col border-foreground max-md:border-b-2 md:col-start-2 md:border-l-2 xl:col-start-3">
        <div className="flex h-12 flex-none items-center border-b-2 border-foreground bg-card px-4 md:h-[52px]">
          <div className={cn(B, "h-4 w-24")} />
        </div>
        <div className="p-3 md:p-5">
          <div className="mx-auto h-56 max-w-[447px] rounded-xl bg-paper p-4 md:h-[420px]">
            <Lines gap="space-y-4" widths={["w-2/5", "w-4/5", "w-full", "w-3/4", "w-5/6"]} />
          </div>
        </div>
      </div>
      <div className="min-h-0 overflow-hidden md:col-start-1 md:row-start-1 xl:col-start-2">
        <div className="flex h-[52px] items-center gap-6 border-b-2 border-foreground bg-card px-5 md:px-7">
          <div className={cn(B, "h-5 w-24")} />
          <div className={cn(B, "h-5 w-16")} />
        </div>
        <div className="p-4 lg:p-5">
          <div className="h-12 rounded-2xl border-2 border-foreground bg-card" />
          <div className="mt-3 flex gap-1.5 overflow-hidden">
            {["w-16", "w-24", "w-20", "w-20", "w-16"].map((width, index) => (
              <div key={index} className={cn(BUTTON, "h-10 flex-none", width)} />
            ))}
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            {Array.from({ length: 12 }, (_, index) => (
              <div key={index} className="h-[60px] rounded-2xl border-2 border-foreground/20 bg-card" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function SignIn() {
  return (
    <div className="desk h-full">
      <div className="mx-auto grid h-full w-full max-w-[1000px] content-center items-center justify-items-center gap-x-14 px-4 pb-12 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="hidden lg:block" />
        <div className={cn(STICKER, "w-full max-w-[440px] p-5 sm:p-8")}>
          <div className={cn(B, "h-8 w-3/4")} />
          <div className={cn(B, "mt-3 h-4 w-full")} />
          <div className={cn(BUTTON, "mt-7 h-12")} />
          <div className={cn(BUTTON, "mt-3 h-12")} />
          <div className={cn(B, "mt-12 h-4 w-20")} />
          <div className={cn(BUTTON, "mt-2 h-12")} />
          <div className={cn(PINK, "mt-5 h-12 rounded-2xl")} />
          <div className={cn(B, "mx-auto mt-7 h-4 w-1/2")} />
        </div>
      </div>
    </div>
  )
}

function Github() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[62px] flex-none items-center border-b-2 border-foreground bg-amber-300 px-5">
        <div className="h-4 w-2/5 max-w-[420px] rounded-lg bg-[#14142b]/15" />
      </div>
      <div className="mx-auto grid w-full max-w-[1280px] flex-1 gap-8 bg-paper p-8 pt-16 md:grid-cols-[296px_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className={cn(B, "h-24 w-24 rounded-full md:h-[260px] md:w-[260px]")} />
          <Lines widths={["w-3/5", "w-2/5"]} />
        </div>
        <div className="space-y-4 rounded-xl border border-foreground/15 p-6">
          <Lines gap="space-y-4" widths={["w-1/4", "w-3/4", "w-full", "w-5/6"]} />
        </div>
      </div>
    </div>
  )
}

function Text() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 md:pt-12">
      <div className={cn(B, "h-9 w-4/5 max-w-[480px] md:h-[52px]")} />
      <div className="mt-8 max-w-[680px]">
        <Lines gap="space-y-4" widths={["w-full", "w-11/12", "w-full", "w-3/5"]} />
      </div>
    </div>
  )
}

interface PageShapeProps {
  shape: Shape
  /** How many cards the account had, when the browser remembers. */
  cards: number
  /** In place of the card, while it is being drawn. */
  story?: ReactNode
  /** The classes that take away a bar the page before left on screen. */
  hideTop?: string
  hideBottom?: string
}

/**
 * A page before it arrives: its bars and its boxes where they will be, so what loads takes their
 * place and nothing moves. The measures are the pages' own; a page that changes its frame changes
 * here too.
 */
export function PageShape({ shape, cards, story, hideTop, hideBottom }: PageShapeProps) {
  const bar = barOf(shape)
  return (
    <div className="flex h-full flex-col">
      {bar === "editor" ? (
        <div className="flex h-16 flex-none items-center gap-4 border-b-2 border-foreground bg-card px-5">
          <div className={cn(B, "h-5 w-5")} />
          <div className={cn(B, "h-5 w-40")} />
          <div className={cn(PINK, "ml-auto hidden h-11 w-32 rounded-xl md:block")} />
        </div>
      ) : (
        bar !== "none" && (
          <TopBar className={cn("static flex-none", bar === "panel" && "hidden md:block", hideTop)}>
            <LogoTag compact={bar === "site"} />
            <div className={cn(B, "ml-4 hidden h-5 w-20 md:block")} />
            <div className={cn(PINK, "ml-auto h-11 w-28 rounded-xl")} />
          </TopBar>
        )
      )}
      <div className="min-h-0 flex-1 overflow-hidden">
        {shape === "home" && <Home />}
        {shape === "plugins" && <Plugins />}
        {shape === "templates" && <Templates />}
        {shape === "template" && <Template />}
        {shape === "sign-in" && <SignIn />}
        {shape === "cards" && <Cards count={cards} />}
        {shape === "first-card" && <FirstCardShape />}
        {shape === "card" && <Card story={story} />}
        {shape === "settings" && <SettingsShape />}
        {shape === "editor" && <Editor />}
        {shape === "github" && <Github />}
        {shape === "text" && <Text />}
      </div>
      {bar === "panel" && (
        <div
          className={cn(
            "h-[calc(4rem+2px+env(safe-area-inset-bottom))] flex-none border-t-2 border-foreground bg-card md:hidden",
            hideBottom
          )}
        />
      )}
      {bar === "editor" && (
        <div className="flex-none border-t-2 border-foreground bg-card p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:hidden">
          <div className={cn(PINK, "h-11 rounded-xl")} />
        </div>
      )}
    </div>
  )
}

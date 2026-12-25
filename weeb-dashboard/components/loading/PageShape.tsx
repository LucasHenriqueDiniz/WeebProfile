import type { ReactNode } from "react"
import { AuthFormShape } from "@/components/auth/AuthFormShape"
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
const SITE = "mx-auto max-w-6xl px-4 pt-8 sm:px-6 md:pt-12"

interface WordsProps {
  widths: string[]
  /** The lines a phone breaks the same words into, after those. */
  phone?: string[]
  /** The height of a line of the text, which the bar is centred in: the block is as tall as the words. */
  line?: string
  bar?: string
  className?: string
}

function Words({ widths, phone = [], line = "h-7", bar = "h-4", className }: WordsProps) {
  return (
    <div className={className}>
      {[...widths, ...phone].map((width, index) => (
        <div key={index} className={cn("flex items-center", line, index >= widths.length && "md:hidden")}>
          <div className={cn(B, bar, width)} />
        </div>
      ))}
    </div>
  )
}

/** The heading of a page of the site. */
function Heading({ words, phone, text = ["w-full", "w-1/2"] }: { words: string; phone?: string[]; text?: string[] }) {
  return (
    <div className="w-full max-w-[640px]">
      <Words widths={[words]} phone={phone} line="h-[39px] md:h-[59px]" bar="h-7 md:h-11" />
      <Words widths={text} phone={["w-1/3"]} className="mt-3" />
    </div>
  )
}

function Home() {
  return (
    <div className="desk h-full">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-3 px-5 pt-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_640px] lg:pt-[10px]">
        <div className="lg:pt-[76px]">
          <div className="flex h-[50px] items-center gap-3 lg:h-[150px] lg:flex-col lg:items-start lg:gap-[15px] lg:pt-2">
            <div className={cn(B, "h-8 w-[228px] lg:h-12 lg:w-[400px]")} />
            <div className={cn(B, "h-[50px] w-[98px] rounded-2xl lg:h-20 lg:w-36")} />
          </div>
          <Words widths={["w-full", "w-11/12", "w-2/3"]} line="h-[26px] lg:h-7" className="mt-3 lg:mt-4" />
          <div className={cn(PINK, "mt-4 h-12 w-[217px] rounded-2xl lg:mt-5 lg:h-14 lg:w-[235px]")} />
          <Words widths={["w-64"]} line="h-6" className="mt-3" />
          <div className="hidden lg:block">
            <Words widths={["w-60"]} line="h-6" className="mt-7" />
            <div className="mt-2 flex gap-3">
              <div className="h-11 w-[290px] rounded-xl border-2 border-foreground/25 bg-card" />
              <div className={cn(BUTTON, "h-11 w-[124px]")} />
            </div>
            <Words widths={["w-80", "w-44", "w-52", "w-36"]} className="mt-5" />
          </div>
        </div>
        <div>
          {/* What Sora says, the pause and Sora herself, sitting on the frame. */}
          <div className="flex h-[75px] items-start justify-end gap-2 lg:h-[88px] lg:items-end">
            <div className="h-[61px] w-[162px] rounded-2xl rounded-br-sm border-2 border-foreground bg-card lg:mb-5 lg:h-[42px] lg:w-[223px]" />
            <div className={cn(BUTTON, "mt-4 h-11 w-11 lg:mb-5")} />
            <div className="mr-2 h-[75px] w-[104px] rounded-t-full bg-foreground/10 lg:mr-2 lg:h-[88px] lg:w-[116px]" />
          </div>
          <div className={cn(STICKER, "h-[627px] overflow-hidden lg:h-[598px]")}>
            <div className="grid grid-cols-3 divide-x-2 divide-foreground border-b-2 border-foreground">
              {["bg-cyan-300", "", ""].map((tone, index) => (
                <div key={index} className={cn("flex h-[81px] items-center justify-center lg:h-[52px]", tone)}>
                  <div className={cn(B, "h-4 w-3/5")} />
                </div>
              ))}
            </div>
            <div className="desk-soft flex h-full flex-col px-5 pt-[134px]">
              <div className="mx-auto h-[270px] w-full max-w-[350px] rounded-2xl border-2 border-foreground/25 bg-card p-6">
                <div className={cn(B, "mx-auto h-[72px] w-[72px] rounded-full")} />
                <div className={cn(B, "mx-auto mt-4 h-6 w-3/5")} />
                <div className={cn(BUTTON, "mt-5 h-12")} />
                <div className={cn(B, "mx-auto mt-5 h-4 w-2/5")} />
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
    <div className={SITE}>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <Heading words="w-11/12 md:w-[500px]" />
        <div className={cn(BUTTON, "h-12 w-[212px] border-2 border-foreground/25")} />
      </div>
      <div className="mt-7 grid items-start gap-x-8 gap-y-4 md:mt-9 lg:grid-cols-[264px_minmax(0,1fr)]">
        <div className={cn(STICKER, "h-14 rounded-2xl lg:h-[664px] lg:rounded-[20px]")}>
          <div className="hidden h-[52px] items-center border-b-2 border-foreground px-4 lg:flex">
            <div className={cn(B, "h-4 w-36")} />
          </div>
          <Words
            className="hidden px-4 pt-2 lg:block"
            line="h-11"
            widths={["w-1/3", "w-4/5", "w-3/5", "w-3/4", "w-1/2", "w-4/5", "w-2/3", "w-3/5", "w-1/3", "w-3/4"]}
          />
        </div>
        <div className="rounded-[24px] border-2 border-foreground bg-muted p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
            <div className={cn(BUTTON, "h-14 w-14 rounded-2xl")} />
            <Words
              className="basis-full sm:flex-1 sm:basis-0"
              widths={["w-40", "w-32"]}
              line="h-[30px] sm:h-7"
              bar="h-5"
            />
            <div className={cn(PINK, "h-12 w-full rounded-2xl sm:w-[248px]")} />
          </div>
          <Words widths={["w-60"]} className="mt-4 sm:mt-6" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="h-[226px] rounded-2xl border-2 border-foreground/25 bg-card" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Templates() {
  return (
    <div className={SITE}>
      <Heading words="w-3/4 md:w-[520px]" phone={["w-3/5"]} />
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
    <div className={SITE}>
      <div className="max-w-[720px] pl-9">
        <Words widths={["w-11/12 md:w-[420px]"]} phone={["w-3/5"]} line="h-[34px] md:h-[50px]" bar="h-7 md:h-9" />
        <Words widths={["w-full"]} phone={["w-11/12", "w-1/3"]} className="mt-2" />
      </div>
      <div className="mt-6 grid items-start gap-5 md:mt-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
        <div className={cn(STICKER, "h-[452px] p-5 lg:col-start-2 lg:row-start-1")}>
          <div className="flex gap-3">
            <div className={cn(PINK, "h-12 flex-1 rounded-2xl")} />
            <div className={cn(BUTTON, "h-12 w-[52px] rounded-2xl")} />
          </div>
          <Words widths={["w-full", "w-3/5"]} line="h-[21px]" className="mt-3" />
          <Words widths={["w-2/5"]} bar="h-5" className="mt-10" />
          <div className="mt-3 flex items-center gap-3">
            <div className={cn(BUTTON, "h-10 w-10")} />
            <Words widths={["w-1/3", "w-4/5"]} line="h-5" className="flex-1" />
          </div>
          <Words widths={["w-1/3"]} bar="h-5" className="mt-12" />
          <Words widths={["w-2/5", "w-1/2", "w-3/5"]} line="h-[30px]" className="mt-2" />
        </div>
        <Readme className="lg:col-start-1 lg:row-start-1" body="h-[440px]" />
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
        <div className="mt-3.5 space-y-2">
          <div className={cn(B, "h-3.5 w-full")} />
          <div className={cn(B, "h-3.5 w-3/5")} />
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
          <Words widths={["w-4/5", "w-full"]} line="h-[38px] md:h-14" bar="h-7 md:h-11" />
          <Words widths={["w-full", "w-2/5"]} className="mt-3 max-w-[460px]" />
          <div className={cn(PINK, "mt-6 h-14 w-full rounded-2xl sm:w-[304px]")} />
          <div className="mt-5 sm:flex sm:gap-5">
            <Words widths={["w-[165px]"]} line="h-11" />
            <Words widths={["w-[211px]"]} line="h-11" />
          </div>
        </div>
        <div className="mx-auto w-full max-w-[400px] pt-[96px]">
          <Readme bar="h-[41px]" body="h-[394px] md:h-[444px]" />
        </div>
      </div>
    </div>
  )
}

interface ReadmeProps {
  className?: string
  /** The classes with the height of its bar and of the page under it. */
  bar?: string
  body?: string
  story?: ReactNode
}

/** A README with a card in it that is still to come, or Sora while it is being drawn. */
function Readme({ className, bar = "h-[50px]", body, story }: ReadmeProps) {
  return (
    <div className={cn("overflow-hidden rounded-[20px] border-2 border-foreground bg-card", className)}>
      <div className={cn("flex items-center border-b-2 border-foreground px-4", bar)}>
        <div className={cn(B, "h-4 w-24")} />
      </div>
      <div className={cn("bg-paper p-3 md:p-6", !story && body)}>
        {story ?? (
          <div className="mx-auto max-w-[415px] py-1">
            <div className="flex items-center gap-3">
              <div className={cn(B, "h-12 w-12 rounded-full")} />
              <Words widths={["w-32", "w-24"]} line="h-6" />
            </div>
            <Words
              className="mt-4"
              line="h-8"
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
        <div className="max-w-full pl-9">
          <Words widths={["w-60 md:w-[420px]"]} phone={["w-44"]} line="h-8 md:h-11" bar="h-7 md:h-9" />
          <Words widths={["w-36"]} line="h-[23px]" className="mt-2" />
        </div>
        <div className="flex gap-2">
          <div className={cn(BUTTON, "h-11 w-[100px]")} />
          <div className={cn(BUTTON, "h-11 w-12 sm:w-32")} />
        </div>
      </div>
      <div className="grid items-start gap-5 py-6 md:py-8 lg:grid-cols-[minmax(0,467px)_minmax(0,1fr)] lg:gap-6">
        <div className={cn("grid gap-5 lg:col-start-2 lg:row-start-1 lg:gap-6", story && "max-lg:hidden")}>
          <div className={cn(STICKER, "h-[405px] p-5 lg:h-[247px]")}>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Words className="flex-1 basis-[260px]" widths={["w-3/4", "w-full", "w-1/2"]} line="h-[23px]" />
              <div className={cn(BUTTON, "h-12 basis-full rounded-2xl lg:basis-[347px]")} />
            </div>
            <div className={cn(BUTTON, "mt-5 h-[140px] lg:h-[62px]")} />
            <Words widths={["w-36"]} line="h-11" className="mt-3" />
          </div>
          <div className={cn(STICKER, "hidden h-[420px] p-5 lg:block")}>
            <Words widths={["w-2/5", "w-full", "w-3/5"]} />
            <div className="mt-5 flex gap-3">
              <div className={cn(BUTTON, "h-11 flex-1")} />
              <div className={cn(BUTTON, "h-11 w-60")} />
            </div>
          </div>
        </div>
        <Readme className="lg:col-start-1 lg:row-start-1" body="h-[600px]" story={story} />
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
          <div className={cn(STICKER, "h-[238px] p-5")}>
            <div className="flex items-center gap-4">
              <div className={cn(B, "h-[72px] w-[72px] rounded-full")} />
              <Words widths={["w-3/5", "w-4/5"]} className="flex-1" />
            </div>
            <Words widths={["w-full", "w-1/4"]} line="h-[23px]" className="mt-4" />
            <div className={cn(BUTTON, "mt-[15px] h-11")} />
          </div>
          <div className={cn(STICKER, "h-[193px] p-5")}>
            <Words widths={["w-1/2"]} bar="h-5" />
            {[0, 1].map((index) => (
              <div key={index} className="mt-3 flex h-12 items-center justify-between">
                <div className={cn(B, "h-4 w-14")} />
                <div className={cn(BUTTON, "h-12 w-[132px]")} />
              </div>
            ))}
          </div>
          <div className={cn(STICKER, "h-[129px] p-5")}>
            <Words widths={["w-2/5", "w-1/2"]} />
            <div className={cn(B, "mt-3 h-4 rounded-full")} />
          </div>
        </div>
        <div className={cn(STICKER, "p-5")}>
          <Words widths={["w-1/3", "w-4/5"]} />
          <div className="mt-4 divide-y-2 divide-border">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="flex h-[70px] items-center gap-4">
                <div className={cn(BUTTON, "h-10 w-10")} />
                <Words widths={["w-2/5", "w-3/5"]} line="h-5" bar="h-3.5" className="flex-1" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Panel>
  )
}

/** One platform on the card, in the list of what is on it. */
const GROUPS = ["h-[151px] xl:h-[127px]", "h-[102px] xl:h-[86px]", "h-[102px] xl:h-[86px]"]
function Groups() {
  return (
    <div className="space-y-3">
      {GROUPS.map((height, index) => (
        <div key={index} className={cn("overflow-hidden rounded-2xl border-2 border-foreground bg-card", height)}>
          <div className="flex h-[50px] items-center gap-3 border-b-2 border-foreground bg-muted px-4 xl:h-[42px]">
            <div className={cn(BUTTON, "h-7 w-7 rounded-lg")} />
            <div className={cn(B, "h-4 w-24")} />
          </div>
          <Words widths={["w-2/5", "w-3/5"]} line="h-[50px] xl:h-[42px]" className="px-4" />
        </div>
      ))}
    </div>
  )
}

/** The editor. With a card in it a phone opens on what the card has, and a new one on what there is to add. */
function Editor({ isNew }: { isNew: boolean }) {
  return (
    <div className="grid h-full min-h-0 grid-rows-[253px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_340px] md:grid-rows-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_475px] xl:grid-cols-[264px_minmax(0,1fr)_475px] 2xl:grid-cols-[264px_minmax(0,1fr)_min(100vw-904px,890px)]">
      <div className="hidden border-r-2 border-foreground bg-card xl:block">
        <div className="flex h-[52px] items-center border-b-2 border-foreground px-4">
          <div className={cn(B, "h-5 w-24")} />
        </div>
        {isNew ? (
          <Words widths={["w-11/12", "w-full", "w-2/3", "w-3/4", "w-4/5"]} line="h-[27px]" className="p-4" />
        ) : (
          <div className="p-3">
            <Groups />
          </div>
        )}
      </div>
      <div className="desk-soft flex min-h-0 flex-col overflow-hidden border-foreground max-md:border-b-2 md:col-start-2 md:border-l-2 xl:col-start-3">
        <div className="flex h-12 flex-none items-center border-b-2 border-foreground bg-card px-4 md:h-[52px]">
          <div className={cn(B, "h-4 w-24")} />
        </div>
        <div className="min-h-0 flex-1 p-3 md:p-4">
          <div className="mx-auto h-full max-w-[441px] rounded-xl border-2 border-foreground/25 bg-paper p-4 md:max-h-[640px]">
            <div className="flex items-center gap-3">
              <div className={cn(B, "h-12 w-12 rounded-full")} />
              <Words widths={["w-32", "w-24"]} line="h-6" />
            </div>
            <Words widths={["w-3/5", "w-full", "w-4/5"]} phone={[]} line="h-8" className="mt-3" />
            <Words
              widths={["w-11/12", "w-3/4", "w-full", "w-5/6", "w-2/3", "w-4/5", "w-1/2", "w-3/4"]}
              line="h-8"
              className="hidden md:block"
            />
          </div>
        </div>
      </div>
      <div className="min-h-0 overflow-hidden md:col-start-1 md:row-start-1 xl:col-start-2">
        <div className="flex h-[52px] items-center gap-8 border-b-2 border-foreground bg-card px-5 md:px-7">
          <div className={cn(B, "h-5 w-20")} />
          <div className={cn(B, "h-5 w-20 xl:hidden")} />
          <div className={cn(B, "h-5 w-14")} />
        </div>
        {!isNew && (
          <div className="p-4 md:hidden">
            <Groups />
          </div>
        )}
        <div className={cn("p-4 md:p-5", !isNew && "max-md:hidden")}>
          <div className="h-12 rounded-2xl border-2 border-foreground bg-card" />
          <div className="mt-3 flex gap-1.5 overflow-hidden">
            {["w-[67px]", "w-[74px]", "w-[75px]", "w-[69px]", "w-[68px]", "w-[66px]", "w-[72px]"].map(
              (width, index) => (
                <div key={index} className={cn(BUTTON, "h-10 flex-none", width)} />
              )
            )}
          </div>
          {[7, 4].map((platforms, index) => (
            <div key={platforms} className={index === 0 ? "mt-6" : "mt-[18px]"}>
              <Words widths={["w-20"]} line="h-[23px]" />
              <div className="mt-[7px] grid gap-2 sm:grid-cols-2">
                {Array.from({ length: platforms }, (_, platform) => (
                  <div key={platform} className="h-[60px] rounded-2xl border-2 border-foreground/20 bg-card" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** The colours the wall of cards opens with, a column at a time from the form out. */
const WALL_SHAPE = [
  ["h-[272px] bg-violet-300", "h-[190px] bg-cyan-300", "h-[216px] bg-sky-300", "h-[158px] bg-emerald-300"],
  ["h-[238px] bg-violet-300", "h-[226px] bg-orange-300", "h-[254px] bg-pink-300"],
  ["h-[157px] bg-lime-300", "h-[258px] bg-emerald-300", "h-[190px] bg-amber-300", "h-[254px] bg-pink-300"],
]

function SignIn({ isNew }: { isNew: boolean }) {
  return (
    <div className="desk h-full lg:flex">
      <div className="flex h-[140px] gap-[18px] overflow-hidden border-b-2 border-foreground px-4 pt-4 lg:h-full lg:min-w-0 lg:flex-1 lg:flex-row-reverse lg:border-b-0 lg:pt-6">
        {WALL_SHAPE.map((column, index) => (
          <div key={index} className="flex w-[216px] flex-none flex-col gap-[18px] lg:w-[318px]">
            {column.map((card, place) => (
              <div
                key={card}
                className={cn(
                  "flex-none rounded-[20px] border-2 border-foreground p-1.5 pt-10",
                  card,
                  place > 0 && "max-lg:hidden"
                )}
              >
                <div className="h-full rounded-[13px] bg-paper" />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="relative mx-auto -mt-4 w-full max-w-[496px] px-3 lg:mx-0 lg:mt-0 lg:flex lg:w-[500px] lg:max-w-none lg:flex-none lg:flex-col lg:justify-center lg:py-2.5 lg:pl-5 lg:pr-8 xl:w-[540px] xl:pr-14">
        <div className="hidden h-[84px] flex-none lg:block" />
        <div className={cn(STICKER, "overflow-hidden")}>
          <div className="grid h-[54px] grid-cols-2 divide-x-2 divide-foreground border-b-2 border-foreground">
            <div className={isNew ? "" : "bg-cyan-300"} />
            <div className={isNew ? "bg-cyan-300" : ""} />
          </div>
          <div className="p-4 pt-5 sm:p-7 sm:pt-6">
            <Words widths={["w-3/4"]} line="h-[31px] md:h-9" bar="h-7" />
            <Words widths={["w-4/5"]} line="h-6" className="mt-1.5" />
            <AuthFormShape fields={isNew ? 2 : 1} className="mt-5" />
            <Words widths={["w-full", "w-3/4"]} line="h-[23px]" className="mt-5" />
          </div>
        </div>
      </div>
    </div>
  )
}

/** The page of the preview that looks like GitHub: the bar over it is ours, the rest is like theirs. */
function Github() {
  return (
    <div className="flex h-full flex-col bg-paper">
      <div className="flex h-[76px] flex-none items-center border-b-2 border-foreground bg-amber-300 px-4 md:h-[62px] md:px-5">
        <div className="h-4 w-2/5 max-w-[420px] rounded-lg bg-[#14142b]/15" />
      </div>
      <div className="flex-none border-b border-foreground/15 bg-foreground/[0.03] px-4 pt-4">
        <div className="flex h-8 items-center gap-3 px-1">
          <div className={cn(B, "h-7 w-7 rounded-full")} />
          <div className={cn(B, "h-4 w-20")} />
        </div>
        <div className="mt-4 flex h-10 items-center gap-6 px-2">
          <div className={cn(B, "h-4 w-20")} />
          <div className={cn(B, "h-4 w-24")} />
          <div className={cn(B, "h-4 w-14")} />
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-[1280px] gap-x-6 gap-y-6 px-4 pt-4 md:grid-cols-[296px_minmax(0,1fr)] md:px-8 md:pt-8">
        <div>
          <div className="flex items-center gap-4 md:block">
            <div className={cn(B, "h-20 w-20 flex-none rounded-full md:h-[296px] md:w-[296px]")} />
            <Words widths={["w-24", "w-24"]} line="h-[29px]" className="md:mt-4" />
          </div>
          <div className={cn(B, "mt-4 h-8")} />
        </div>
        <div className="mt-14 h-[900px] rounded-md border border-foreground/15 p-4 md:mt-0 md:p-6">
          <div className={cn(B, "h-4 w-36")} />
        </div>
      </div>
    </div>
  )
}

function Text() {
  return (
    <div className={SITE}>
      <Heading words="w-11/12 md:w-[480px]" phone={["w-3/5"]} text={["w-full", "w-11/12", "w-2/3"]} />
      <Words widths={["w-60"]} line="h-[23px]" className="mt-3" />
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_264px]">
        <div className={cn(STICKER, "h-[1200px] p-5 sm:p-8 md:p-10")}>
          {[0, 1, 2].map((index) => (
            <div key={index} className="mb-9 max-w-[680px]">
              <Words widths={["w-2/5"]} bar="h-6" />
              <Words widths={["w-full", "w-11/12", "w-full", "w-3/5"]} className="mt-3" />
            </div>
          ))}
        </div>
        <Words
          className="hidden border-l-2 border-foreground pl-4 lg:block"
          line="h-11"
          widths={["w-1/2", "w-4/5", "w-3/5", "w-4/5", "w-1/2", "w-3/5"]}
        />
      </div>
    </div>
  )
}

/** The page of an address that leads nowhere: a README whose card is not there. */
function Lost() {
  return (
    <div className={SITE}>
      <div className="mx-auto grid max-w-[900px] items-center gap-x-12 gap-y-8 md:min-h-[440px] md:grid-cols-[minmax(0,1fr)_340px]">
        <div className="max-md:order-2">
          <Words widths={["w-4/5", "w-3/5"]} line="h-[39px] md:h-[52px]" bar="h-7 md:h-10" />
          <Words widths={["w-full", "w-11/12"]} phone={["w-1/2"]} className="mt-3 max-w-[460px]" />
          <div className="mt-6 flex flex-wrap gap-3">
            <div className={cn(PINK, "h-12 w-[194px] rounded-2xl max-sm:w-full")} />
            <div className={cn(BUTTON, "h-12 w-[157px] rounded-2xl max-sm:w-full")} />
          </div>
        </div>
        <div className={cn(STICKER, "mx-auto h-[343px] w-full max-w-[340px] overflow-hidden")}>
          <div className="flex h-[39px] items-center border-b-2 border-foreground px-4">
            <div className={cn(B, "h-4 w-16")} />
          </div>
          <div className="h-full bg-paper px-5 pt-5">
            <div className="h-full rounded-xl border-2 border-dashed border-foreground/35" />
          </div>
        </div>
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
        <div className="flex h-16 flex-none items-center gap-3 border-b-2 border-foreground bg-card px-2 md:px-4">
          <div className="flex h-11 w-10 items-center justify-center">
            <div className={cn(B, "h-5 w-5")} />
          </div>
          <div className={cn(B, "h-5 w-40")} />
          {shape === "editor" && <div className={cn(BUTTON, "ml-auto h-11 w-11 md:w-[178px]")} />}
          <div className={cn(PINK, "hidden h-11 w-[139px] rounded-xl md:block", shape === "new-card" && "ml-auto")} />
        </div>
      ) : (
        bar !== "none" && (
          <TopBar className={cn("static flex-none", bar === "panel" && "hidden md:block", hideTop)}>
            <LogoTag compact={bar === "site"} />
            <div className={cn(B, "ml-4 hidden h-5 w-20 md:block")} />
            <div className="ml-auto flex items-center gap-2.5">
              {/* Nothing to create on the way in, nor before the first card, which has its own button. */}
              {!["sign-in", "sign-up", "first-card"].includes(shape) && (
                <div className={cn(PINK, "h-11 w-[121px] rounded-xl")} />
              )}
              <div className={cn(B, "mr-2.5 h-5 w-6 md:hidden")} />
            </div>
          </TopBar>
        )
      )}
      <div className="min-h-0 flex-1 overflow-hidden">
        {shape === "home" && <Home />}
        {shape === "plugins" && <Plugins />}
        {shape === "templates" && <Templates />}
        {shape === "template" && <Template />}
        {(shape === "sign-in" || shape === "sign-up") && <SignIn isNew={shape === "sign-up"} />}
        {shape === "cards" && <Cards count={cards} />}
        {shape === "first-card" && <FirstCardShape />}
        {shape === "card" && <Card story={story} />}
        {shape === "settings" && <SettingsShape />}
        {(shape === "editor" || shape === "new-card") && <Editor isNew={shape === "new-card"} />}
        {shape === "github" && <Github />}
        {shape === "text" && <Text />}
        {shape === "lost" && <Lost />}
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

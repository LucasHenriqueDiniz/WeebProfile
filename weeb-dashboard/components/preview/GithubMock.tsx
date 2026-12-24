import type { ReactNode } from "react"
import { Book, BookMarked, Code, FileText, Folder, Star } from "lucide-react"
import { FaGithub } from "react-icons/fa"
import { cn } from "@/lib/utils"
import type { GithubPage } from "./GithubPage"

/**
 * A page that looks like GitHub's, with the person's own card in the README. Its words are
 * GitHub's, which has no other language. What is not known about the person is a grey bar,
 * never something made up.
 */

const INK = {
  light: {
    page: "bg-white text-[#1f2328]",
    bar: "bg-[#f6f8fa]",
    line: "border-[#d1d9e0]",
    muted: "text-[#59636e]",
    blank: "bg-[#eaeef2]",
  },
  dark: {
    page: "bg-[#0d1117] text-[#f0f6fc]",
    bar: "bg-[#010409]",
    line: "border-[#3d444d]",
    muted: "text-[#9198a1]",
    blank: "bg-[#212830]",
  },
} as const

const GITHUB_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'

interface MockProps {
  page: GithubPage
  /** The narrow layout, whatever the size of the window. */
  phone: boolean
  login: string
  avatar: string | null
  children: ReactNode
}

function Avatar({ src, login, className }: { src: string | null; login: string; className: string }) {
  return src ? (
    <img src={src} alt="" className={cn("rounded-full object-cover", className)} />
  ) : (
    <span className={cn("flex items-center justify-center rounded-full bg-pink-300 text-[#14142b]", className)}>
      {login[0]?.toUpperCase()}
    </span>
  )
}

function Frame({
  page,
  path,
  tabs,
  children,
}: {
  page: GithubPage
  path: ReactNode
  tabs: { label: string; icon: typeof Book }[]
  children: ReactNode
}) {
  const ink = INK[page]
  return (
    // Nothing on it answers: it is a picture of the page, and the card's links are for the README.
    <div
      inert
      className={cn("min-h-full text-[14px]", ink.page)}
      style={{ colorScheme: page, fontFamily: GITHUB_FONT }}
    >
      <div className={cn("border-b", ink.bar, ink.line)}>
        <div className="flex h-16 items-center gap-3 px-4">
          <FaGithub className="h-8 w-8 flex-none" />
          <span className="truncate font-semibold">{path}</span>
        </div>
        <div className="flex gap-1 overflow-hidden px-3">
          {tabs.map(({ label, icon: Icon }, index) => (
            <span
              key={label}
              className={cn(
                "flex h-10 flex-none items-center gap-2 border-b-2 px-2",
                index === 0 ? "border-[#fd8c73] font-semibold" : "border-transparent"
              )}
            >
              <Icon className={cn("h-4 w-4", ink.muted)} />
              {label}
            </span>
          ))}
        </div>
      </div>
      {children}
    </div>
  )
}

export function GithubProfile({ page, phone, login, avatar, name, children }: MockProps & { name: string }) {
  const ink = INK[page]
  return (
    <Frame
      page={page}
      path={login}
      tabs={[
        { label: "Overview", icon: Book },
        { label: "Repositories", icon: BookMarked },
        { label: "Stars", icon: Star },
      ]}
    >
      <div
        className={cn(
          "mx-auto max-w-[1280px] p-4",
          !phone && "grid grid-cols-[minmax(200px,296px)_minmax(0,1fr)] gap-6 p-8"
        )}
      >
        <div>
          <div className={cn(phone && "flex items-center gap-4")}>
            <Avatar
              src={avatar}
              login={login}
              className={cn("border", ink.line, phone ? "h-20 w-20 text-3xl" : "aspect-square w-full text-8xl")}
            />
            <div className={cn("min-w-0", !phone && "py-4")}>
              <p className="truncate text-[24px] font-semibold leading-tight">{name}</p>
              <p className={cn("truncate text-[20px] font-light leading-snug", ink.muted)}>{login}</p>
            </div>
          </div>
          <span
            className={cn(
              "flex h-8 items-center justify-center rounded-md border font-medium",
              ink.line,
              page === "dark" ? "bg-[#212830]" : "bg-[#f6f8fa]",
              phone && "mt-4"
            )}
          >
            Edit profile
          </span>
          <div aria-hidden className="mt-4 space-y-2.5">
            <span className={cn("block h-3 w-3/4 rounded-full", ink.blank)} />
            <span className={cn("block h-3 w-1/2 rounded-full", ink.blank)} />
          </div>
        </div>

        <div className={cn("min-w-0", phone && "mt-6")}>
          <div className={cn("rounded-md border", ink.line, phone ? "p-4" : "p-6")}>
            <p className="mb-4 font-mono text-[12px]">
              {login}
              <span className={ink.muted}> / </span>README<span className={ink.muted}>.md</span>
            </p>
            {children}
          </div>
          <p className="mb-2 mt-6 text-[16px]">Pinned</p>
          <div aria-hidden className={cn("grid gap-4", !phone && "grid-cols-2")}>
            {["w-2/5", "w-1/3", "w-1/2", "w-2/5"].map((width, index) => (
              <div key={index} className={cn("space-y-3 rounded-md border p-4", ink.line)}>
                <span className={cn("block h-3.5 rounded-full", ink.blank, width)} />
                <span className={cn("block h-3 w-4/5 rounded-full", ink.blank)} />
                <span className={cn("block h-3 w-1/4 rounded-full", ink.blank)} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Frame>
  )
}

export function GithubRepository({ page, phone, login, avatar, repo, children }: MockProps & { repo: string }) {
  const ink = INK[page]
  const about = (
    <div className={cn(phone && "mb-6")}>
      <p className="mb-3 text-[16px] font-semibold">About</p>
      <div aria-hidden className="space-y-2.5">
        <span className={cn("block h-3 w-full rounded-full", ink.blank)} />
        <span className={cn("block h-3 w-2/3 rounded-full", ink.blank)} />
      </div>
    </div>
  )
  return (
    <Frame
      page={page}
      path={
        <>
          <span className="font-normal">{login}</span>
          <span className={cn("font-normal", ink.muted)}> / </span>
          {repo}
        </>
      }
      tabs={[
        { label: "Code", icon: Code },
        { label: "Issues", icon: Book },
        { label: "Pull requests", icon: BookMarked },
      ]}
    >
      <div className={cn("mx-auto max-w-[1280px] p-4", !phone && "px-8 py-6")}>
        <p className={cn("mb-4 flex items-center gap-2.5 border-b pb-4 text-[20px] font-semibold", ink.line)}>
          <Avatar src={avatar} login={login} className="h-6 w-6 text-xs" />
          <span className="truncate">{repo}</span>
          <span className={cn("rounded-full border px-2 py-0.5 text-[12px] font-medium", ink.line, ink.muted)}>
            Public
          </span>
        </p>
        <div className={cn(!phone && "grid grid-cols-[minmax(0,1fr)_minmax(200px,296px)] gap-6")}>
          {phone && about}
          <div className="min-w-0">
            <ul className={cn("divide-y rounded-md border", ink.line)}>
              {[
                { name: "src", icon: Folder },
                { name: "README.md", icon: FileText },
              ].map(({ name, icon: Icon }) => (
                <li key={name} className={cn("flex h-10 items-center gap-3 px-4", ink.line)}>
                  <Icon className={cn("h-4 w-4", ink.muted)} />
                  {name}
                  <span aria-hidden className={cn("ml-auto h-3 w-24 rounded-full", ink.blank)} />
                </li>
              ))}
            </ul>
            <div className={cn("mt-4 rounded-md border", ink.line)}>
              <p className={cn("flex h-12 items-center gap-2 border-b px-4 font-semibold", ink.line)}>
                <Book className={cn("h-4 w-4", ink.muted)} />
                README
              </p>
              <div className={phone ? "p-4" : "p-8"}>{children}</div>
            </div>
          </div>
          {!phone && about}
        </div>
      </div>
    </Frame>
  )
}

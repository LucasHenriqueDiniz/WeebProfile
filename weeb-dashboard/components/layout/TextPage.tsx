import type { ReactNode } from "react"
import { STICKER } from "@/components/landing/sticker"
import { useDocumentTitle } from "@/hooks/useDocumentTitle"
import { cn } from "@/lib/utils"
import { SiteHeading, SitePage } from "./SitePage"

export interface TextSection {
  heading: string
  /** A paragraph, or the items of a list. */
  body: (string | string[])[]
}

interface TextPageProps {
  title: string
  /** Under the title: when it last changed. */
  note?: ReactNode
  intro: ReactNode
  /** The name of the list of sections, for screen readers. */
  indexLabel: string
  sections: TextSection[]
  /** After the last section. */
  children?: ReactNode
}

const anchor = (index: number) => `s${index + 1}`

/**
 * A page to read, such as the terms and the privacy policy: the text on paper, in lines that are
 * not too long, and its sections at the side, which stay while it scrolls. On a phone the
 * sections are only headings: the list would be read before the text.
 */
export function TextPage({ title, note, intro, indexLabel, sections, children }: TextPageProps) {
  useDocumentTitle(title)
  return (
    <SitePage>
      <SiteHeading title={title} subtitle={intro} />
      {note && <p className="mt-3 text-[15px] font-bold">{note}</p>}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_264px]">
        <article className={cn(STICKER, "p-5 sm:p-8 md:p-10")}>
          {sections.map((section, index) => (
            <section
              key={section.heading}
              id={anchor(index)}
              className={cn("max-w-[680px] scroll-mt-24", index > 0 && "mt-9")}
            >
              <h2 className="font-display text-[22px] leading-tight">{section.heading}</h2>
              {section.body.map((block, position) =>
                typeof block === "string" ? (
                  <p key={position} className="mt-3 text-[16px] leading-[1.7]">
                    {block}
                  </p>
                ) : (
                  <ul key={position} className="mt-3 space-y-2.5 text-[16px] leading-[1.65]">
                    {block.map((item) => (
                      <li key={item} className="flex gap-3">
                        <span
                          aria-hidden
                          className="mt-[9px] h-2.5 w-2.5 flex-none rounded-[3px] border-2 border-foreground bg-cyan-300"
                        />
                        <span className="min-w-0">{item}</span>
                      </li>
                    ))}
                  </ul>
                )
              )}
            </section>
          ))}
          {children && <div className="mt-10 max-w-[680px] border-t-2 border-border pt-6">{children}</div>}
        </article>

        <nav aria-label={indexLabel} className="sticky top-24 hidden lg:block">
          <ol className="border-l-2 border-foreground">
            {sections.map((section, index) => (
              <li key={section.heading}>
                <a
                  href={`#${anchor(index)}`}
                  className="flex min-h-11 items-center py-1 pl-4 text-[15px] font-bold leading-snug text-muted-foreground hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </SitePage>
  )
}

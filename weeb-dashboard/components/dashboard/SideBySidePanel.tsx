import { useState } from "react"
import { Check, Columns2, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PanelCard, Snippet } from "@/components/dashboard/PanelCard"
import { useTranslations } from "@/i18n/use-translations"
import { useToast } from "@/hooks/use-toast"
import { useCardTitle } from "@/lib/plugins/card-title"
import { generateMarkdownForMultipleHalf } from "@/lib/utils/markdown"
import { publicSvgUrl } from "@/lib/utils/svg-url"
import { embedAltFor } from "@/lib/utils/embed-prefs"

interface HalfSvg {
  id: string
  name: string
  pluginsOrder?: string | null
  pluginsConfig?: unknown
}

/**
 * The open SVG and the user's other half-width SVGs in one snippet, two per row. Shown
 * only for a half SVG when there is another one to pair it with.
 */
export function SideBySidePanel({
  current,
  currentAlt,
  others,
}: {
  current: HalfSvg
  currentAlt: string
  others: HalfSvg[]
}) {
  const t = useTranslations("embed.sideBySide")
  const { toast } = useToast()
  const { cardTitle } = useCardTitle()
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const [copied, setCopied] = useState(false)

  const chosen = others.filter((svg) => !excluded.has(svg.id))
  const snippet = generateMarkdownForMultipleHalf([
    { alt: currentAlt, url: publicSvgUrl(current.id) },
    ...chosen.map((svg) => ({ alt: embedAltFor(svg), url: publicSvgUrl(svg.id) })),
  ])

  const toggle = (id: string) =>
    setExcluded((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet)
      setCopied(true)
      toast({ title: t("toastCopied"), description: t("toastCopiedDescription", { count: chosen.length + 1 }) })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({ title: t("toastError"), variant: "destructive" })
    }
  }

  return (
    <PanelCard
      icon={Columns2}
      title={t("title")}
      action={
        <Button variant="outline" size="sm" onClick={copy} disabled={chosen.length === 0}>
          {copied ? <Check strokeWidth={3} /> : <Copy />}
          {copied ? t("copied") : t("copy")}
        </Button>
      }
    >
      <p className="mb-3 text-[14px] leading-snug text-muted-foreground">{t("description")}</p>
      <ul className="mb-3">
        <li className="flex min-h-9 items-center gap-2.5 text-[15px] font-bold">
          <input type="checkbox" checked disabled className="h-5 w-5 flex-none accent-cyan-500" />
          <span className="truncate">{cardTitle(current)}</span>
        </li>
        {others.map((svg) => (
          <li key={svg.id}>
            <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[15px]">
              <input
                type="checkbox"
                checked={!excluded.has(svg.id)}
                onChange={() => toggle(svg.id)}
                className="h-5 w-5 flex-none accent-cyan-500"
              />
              <span className="truncate">{cardTitle(svg)}</span>
            </label>
          </li>
        ))}
      </ul>
      <Snippet>{snippet}</Snippet>
    </PanelCard>
  )
}

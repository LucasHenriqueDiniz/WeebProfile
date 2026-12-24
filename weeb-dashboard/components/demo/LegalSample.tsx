import { TextPage } from "@/components/layout/TextPage"
import { useNoIndex } from "@/hooks/useNoIndex"
import { Link, usePathname } from "@/i18n/navigation"
import { LEGAL_SAMPLE } from "@/lib/demo/legal-sample"

/** /terms and /privacy on a preview deploy, with the text that is still a draft (PR #169). */
export default function LegalSample() {
  useNoIndex()
  const page = usePathname().startsWith("/privacy") ? "privacy" : "terms"
  const other = page === "terms" ? "privacy" : "terms"
  const text = LEGAL_SAMPLE[page]
  return (
    <TextPage
      key={page}
      title={text.title}
      intro={text.intro}
      note="Rascunho: o texto ainda não foi aprovado."
      indexLabel="Partes desta página"
      sections={text.sections}
    >
      <Link
        href={`/${other}`}
        className="inline-flex min-h-11 items-center text-[16px] font-extrabold text-link underline decoration-2 underline-offset-4"
      >
        {LEGAL_SAMPLE[other].title}
      </Link>
    </TextPage>
  )
}

import { SitePage } from "@/components/layout/SitePage"
import { TemplateDetailClient } from "@/components/templates/TemplateDetailClient"
import { useParams } from "@/src/compat/next-navigation"

export default function TemplateDetailPage() {
  const params = useParams<{ id: string }>()
  return (
    <SitePage>
      <TemplateDetailClient templateId={params.id} />
    </SitePage>
  )
}

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { useSearchParams } from "@/src/compat/next-navigation"
import { useAuth } from "@/hooks/useAuth"
import PageWaiting from "@/components/loading/PageWaiting"
import { Wizard, type OpenAt } from "@/components/wizard/Wizard"
import { forgetWizardUIState } from "@/hooks/useWizardUIState"
import { parseStarter } from "@/lib/plugins/starter"
import { useWizardStore } from "@/stores/wizard-store"
import { selectHasResumableDraft, selectPluginsWithSections } from "@/stores/wizard-selectors"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useTranslations } from "@/i18n/use-translations"
import { PREVIEW_HANDOFF_SOURCE, parsePreviewRequest } from "@/lib/preview/public-preview"
import { forgetReturnTo, withReturnTo } from "@/lib/return-to"
import { useToast } from "@/hooks/use-toast"
import { useWizardBootstrap } from "@/hooks/useWizardBootstrap"

export default function NewProfileSvgPage() {
  const t = useTranslations("wizard")
  const { toast } = useToast()
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { reset, startWith, loadFromTemplate, loadFromPreview } = useWizardStore()
  useWizardBootstrap()
  const hasResetRef = useRef(false)
  const [showResumeDialog, setShowResumeDialog] = useState(false)
  const [isLoadingTemplate, setIsLoadingTemplate] = useState(false)

  // A card that starts now opens the editor afresh, on its first plugin when it has one:
  // that is where whose data to show is asked. A draft opens where it was left.
  const [editor, setEditor] = useState<{ id: number; openAt?: OpenAt }>({ id: 0 })
  const openEditor = useCallback((plugin?: string) => {
    forgetWizardUIState()
    setEditor(({ id }) => ({ id: id + 1, openAt: plugin ? { plugin } : undefined }))
  }, [])

  // Get template ID from URL
  const templateId = searchParams.get("template")

  // The card a visitor built on the landing page before signing up (?source=preview&plugin=…).
  // Read once: loadFromPreview is applied a single time, and the parse is a whitelist.
  const [previewHandoff] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("source") !== PREVIEW_HANDOFF_SOURCE) return null
    const parsed = parsePreviewRequest(params)
    return parsed.ok ? parsed.value : null
  })

  // The plugins picked before the editor (?start=github,steam), in the dashboard or on /plugins.
  const [starter] = useState(() => parseStarter(new URLSearchParams(window.location.search)))

  useEffect(() => {
    if (previewHandoff && user && !authLoading && !hasResetRef.current) {
      loadFromPreview(previewHandoff)
      hasResetRef.current = true
      forgetReturnTo()
      openEditor(previewHandoff.plugin)
    }
  }, [previewHandoff, user, authLoading, loadFromPreview, openEditor])

  // A new card left half-made, not a saved card the edit page loaded into the same store.
  const hasSavedData = useWizardStore(selectHasResumableDraft)

  // Load template data if template ID is provided, once per template id. This effect
  // used to list isLoadingTemplate in its deps and check it here: each finished load
  // set it back to false, which ran the effect again, so the page refetched the
  // template in a loop and never left the loading screen.
  const requestedTemplateRef = useRef<string | null>(null)
  useEffect(() => {
    if (templateId && user && !authLoading && requestedTemplateRef.current !== templateId) {
      requestedTemplateRef.current = templateId
      setIsLoadingTemplate(true)

      fetch(`/api/templates/${templateId}`)
        .then((response) => {
          if (!response.ok) {
            throw new Error("Template not found")
          }
          return response.json()
        })
        .then((data: any) => {
          if (!data?.template) throw new Error("Template not found")
          loadFromTemplate(data.template)
          hasResetRef.current = true
          openEditor(selectPluginsWithSections(useWizardStore.getState())[0])
        })
        .catch((error) => {
          console.error("Error loading template:", error)
          // Say so and leave the wizard alone. This used to reset it, which silently
          // wiped a saved draft. Dropping the template from the URL lets the page go
          // on as if none was asked for: it offers to resume a draft, or starts fresh.
          toast({
            title: t("templateLoadError.title"),
            description: t("templateLoadError.description"),
            variant: "destructive",
          })
          const rest = new URLSearchParams(searchParams.toString())
          rest.delete("template")
          const query = rest.toString()
          router.replace(`/dashboard/new/profile${query ? `?${query}` : ""}`)
        })
        .finally(() => {
          setIsLoadingTemplate(false)
        })
    }
  }, [templateId, user, authLoading, loadFromTemplate, toast, t, searchParams, router, openEditor])

  const startFresh = useCallback(() => {
    if (starter.length > 0) startWith(starter)
    else reset()
    hasResetRef.current = true
    openEditor(starter[0])
  }, [starter, startWith, reset, openEditor])

  useEffect(() => {
    if (!authLoading && !user) {
      // Back here after signing in, with the same query: a template or a previewed card. Once: this
      // page stays until the next one is ready, and by then the address is the sign-in's.
      if (window.location.pathname.startsWith("/login")) return
      router.push(withReturnTo("/login", `${window.location.pathname}${window.location.search}`))
      return
    }

    // Only check for saved data after auth is loaded and we have a user
    // Skip if we're loading a template
    if (user && !authLoading && !hasResetRef.current && !isLoadingTemplate) {
      if (previewHandoff) {
        // Applied by the effect above; the visitor chose this card, nothing to resume.
      } else if (hasSavedData && !templateId) {
        setShowResumeDialog(true)
      } else if (!templateId) {
        startFresh()
      }
    }
  }, [user, authLoading, router, startFresh, hasSavedData, templateId, isLoadingTemplate, previewHandoff])

  const handleStartFresh = () => {
    startFresh()
    setShowResumeDialog(false)
  }

  const handleContinue = () => {
    hasResetRef.current = true
    setShowResumeDialog(false)
  }

  // Signed out too: the wait goes on until the sign-in page takes the place of this one.
  if (!user || isLoadingTemplate) return <PageWaiting />

  return (
    <>
      <Dialog open={showResumeDialog} onOpenChange={() => {}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("resumeDialog.title")}</DialogTitle>
            <DialogDescription>{t("resumeDialog.description")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleStartFresh}>
              {t("resumeDialog.startFresh")}
            </Button>
            <Button onClick={handleContinue}>{t("resumeDialog.continue")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Wizard key={editor.id} openAt={editor.openAt} />
    </>
  )
}

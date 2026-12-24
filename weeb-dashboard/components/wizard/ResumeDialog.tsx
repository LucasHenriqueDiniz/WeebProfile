"use client"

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

interface ResumeDialogProps {
  open: boolean
  /** The card exists and was being changed; without it, it is a new one. */
  saved?: boolean
  onContinue: () => void
  onDiscard: () => void
}

/** Offers what was left unsaved in an editor. Closed without an answer, nothing is thrown away. */
export function ResumeDialog({ open, saved = false, onContinue, onDiscard }: ResumeDialogProps) {
  const t = useTranslations("wizard.resumeDialog")
  return (
    <Dialog open={open} onOpenChange={(stays) => !stays && onContinue()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(saved ? "saved.title" : "title")}</DialogTitle>
          <DialogDescription>{t(saved ? "saved.description" : "description")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onDiscard}>
            {t(saved ? "saved.discard" : "startFresh")}
          </Button>
          <Button onClick={onContinue}>{t("continue")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

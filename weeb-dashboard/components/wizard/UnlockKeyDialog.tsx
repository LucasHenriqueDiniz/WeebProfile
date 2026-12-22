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
import type { usePluginKeys } from "./usePluginKeys"

/** Asks before a key that is already saved can be replaced. */
export function UnlockKeyDialog({
  unlockDialog,
  setUnlockDialog,
  confirmUnlock,
}: Pick<ReturnType<typeof usePluginKeys>, "unlockDialog" | "setUnlockDialog" | "confirmUnlock">) {
  const t = useTranslations("wizard.secrets")
  return (
    <Dialog open={!!unlockDialog} onOpenChange={(open) => !open && setUnlockDialog(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("unlockTitle")}</DialogTitle>
          <DialogDescription>{t("unlockDescription")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setUnlockDialog(null)}>
            {t("cancel")}
          </Button>
          <Button variant="destructive" onClick={confirmUnlock}>
            {t("unlockConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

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
import { ProfileConfigModal } from "./ProfileConfigModal"
import type { PluginWorkspace } from "./usePluginWorkspace"

// Dialogs compartilhados entre a lista e o detalhe (perfil, desbloqueio de secret) -
// montados uma vez, nao duplicados em cada coluna.
export function PluginWorkspaceDialogs({ workspace }: { workspace: PluginWorkspace }) {
  const {
    showProfileModal,
    setShowProfileModal,
    enabledPlugins,
    unlockDialog,
    setUnlockDialog,
    confirmUnlock,
    refreshSecretsPresence,
  } = workspace
  const t = useTranslations("wizard.secrets")

  return (
    <>
      <ProfileConfigModal
        open={showProfileModal}
        onOpenChange={setShowProfileModal}
        enabledPlugins={enabledPlugins}
        onSave={async () => {
          await refreshSecretsPresence()
        }}
      />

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
    </>
  )
}

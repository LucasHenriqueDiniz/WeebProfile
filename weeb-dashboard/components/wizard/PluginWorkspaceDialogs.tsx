"use client"

import { ProfileConfigModal } from "./ProfileConfigModal"
import { UnlockKeyDialog } from "./UnlockKeyDialog"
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

      <UnlockKeyDialog unlockDialog={unlockDialog} setUnlockDialog={setUnlockDialog} confirmUnlock={confirmUnlock} />
    </>
  )
}

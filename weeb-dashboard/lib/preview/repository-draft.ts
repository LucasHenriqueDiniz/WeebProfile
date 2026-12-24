import { useRepositoryWizardStore, type RepositoryWizardState } from "@/stores/repository-wizard-store"

/**
 * The repository card being edited, for the page that shows it on GitHub in another tab. The
 * profile's draft is already kept in this browser by its store; this one was only in memory.
 */
export const REPOSITORY_DRAFT_KEY = "weeb:repository-draft"

/** Writes the draft now and on every change, until the editor closes. */
export function shareRepositoryDraft(): () => void {
  const write = (state: RepositoryWizardState) => {
    try {
      // Only what is data: JSON leaves the store's functions out.
      localStorage.setItem(REPOSITORY_DRAFT_KEY, JSON.stringify(state))
    } catch {
      // Storage blocked or full: the preview shows the card as it was last written.
    }
  }
  write(useRepositoryWizardStore.getState())
  return useRepositoryWizardStore.subscribe(write)
}

/** Puts the shared draft in this tab's store. */
export function readRepositoryDraft(): void {
  try {
    const draft = JSON.parse(localStorage.getItem(REPOSITORY_DRAFT_KEY) ?? "null") as Partial<RepositoryWizardState>
    if (draft && typeof draft === "object") useRepositoryWizardStore.setState(draft)
  } catch {
    // Nothing to read: the store's own example stays.
  }
}

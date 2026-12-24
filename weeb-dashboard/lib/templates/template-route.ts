import { redirect } from "@tanstack/react-router"

/**
 * The wizard a template opens in. A template is a profile layout and only the profile
 * wizard reads `?template=`; the repository wizard has no templates.
 */
export const TEMPLATE_WIZARD_PATH = "/dashboard/new/profile"

/** Where "Use template" goes. */
export function templateWizardHref(templateId: string): string {
  return `${TEMPLATE_WIZARD_PATH}?${new URLSearchParams({ template: templateId })}`
}

/**
 * beforeLoad for /dashboard/new: a new card starts in the profile editor. The address stays for
 * the links that point to it, and the whole query goes along, a template's id among it.
 */
export function openEditor({ search }: { search: Record<string, unknown> }): never {
  throw redirect({ to: TEMPLATE_WIZARD_PATH, search, replace: true })
}

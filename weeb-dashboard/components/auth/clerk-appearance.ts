import type { AuthStep } from "@/lib/auth/step"

/**
 * Clerk's forms in the look of the site (BRAND.md): ink outlines, GitHub in ink as on the home, a
 * pink button to go on. The colours are the tokens of src/globals.css, so they follow the theme. The
 * `!`: Clerk's own styles come later in the page, and draw the outlines as shadows.
 */
const FOCUS = "focus:!outline focus:!outline-[3px] focus:!outline-offset-2 focus:!outline-ring"
const FIELD = `!rounded-xl !border-2 !border-solid !border-foreground bg-card text-foreground !shadow-none ${FOCUS}`
const LINK = "font-bold text-link underline decoration-2 underline-offset-4 hover:text-link"
const BLOCK_BUTTON =
  "min-h-12 !rounded-xl !border-2 !border-solid !border-foreground bg-card text-[16px] font-bold text-foreground !shadow-none transition-colors hover:bg-accent"

const appearance = {
  variables: {
    colorPrimary: "hsl(var(--primary))",
    colorBackground: "transparent",
    colorText: "hsl(var(--foreground))",
    colorTextSecondary: "hsl(var(--muted-foreground))",
    colorInputBackground: "hsl(var(--card))",
    colorInputText: "hsl(var(--foreground))",
    colorDanger: "hsl(var(--destructive))",
    borderRadius: "0.75rem",
    fontSize: "1rem",
    fontFamily: "var(--font-body)",
  },
  elements: {
    rootBox: "w-full",
    // Clerk renders card INSIDE a separate cardBox wrapper that ships its own default
    // box-shadow/border-radius/overflow-hidden (a full modal elevation) - zeroing only
    // `card` (the inner element) left this outer wrapper's shadow forming an invisible
    // panel around the whole form. Both must be neutralized. It also ships its own width
    // (400px), wider than the panel on a phone and narrower on a tablet.
    cardBox: "w-full max-w-full shadow-none bg-transparent border-0 rounded-none overflow-visible",
    // What is wrong with the whole form goes under its button, so that nothing moves: the first
    // place in the card is where Clerk puts it, inside a box that opens.
    card: "bg-transparent shadow-none p-0 w-full gap-5 [&>.cl-collapsible:has(.cl-alert)]:order-last",
    main: "w-full",
    // Clerk's own footer ("Secured by Clerk" / dev-mode notice) ships a dot-grid
    // background-image of its own - hide it entirely (the two tabs over the form lead from
    // one way in to the other).
    footer: "hidden",
    // One over the other, with their whole names: the first is how most people come in.
    socialButtons: "!grid !grid-cols-1 gap-3",
    socialButtonsBlockButton: BLOCK_BUTTON,
    socialButtonsBlockButtonText: "text-foreground text-[16px] font-bold",
    // Ícones monocromáticos (GitHub) o Clerk desenha como máscara CSS, e aí o
    // background-color É a tinta -- o default dele é rgb(33,33,38), quase invisível
    // no tema escuro. Só o variante __github: o do Google é background-image colorido
    // e ganharia um bloco sólido atrás.
    socialButtonsBlockButton__github:
      "!border-transparent !bg-[#14142b] hover:!bg-[#2b2b4d] dark:!bg-white dark:hover:!bg-cyan-100",
    socialButtonsBlockButtonText__github: "!text-white dark:!text-[#14142b]",
    socialButtonsProviderIcon__github: "bg-white dark:bg-[#14142b]",
    dividerLine: "h-0.5 bg-border",
    dividerText: "px-3 text-[14px] font-bold text-muted-foreground",
    // What is wrong with a field goes under it, in a line that is always there: Clerk opens the
    // room for it when it comes, and the button moved away from under the pointer.
    formField: "!-mb-7 [&>div:last-child]:!min-h-[34px]",
    formFieldLabel: "text-[15px] font-bold text-foreground",
    formFieldErrorText: "!text-[14px] font-bold !text-destructive",
    formFieldSuccessText: "!text-[14px] font-bold !text-foreground",
    formFieldWarningText: "!text-[14px] font-bold !text-foreground",
    formFieldInfoText: "!text-[14px] !text-muted-foreground",
    otpCodeFieldErrorText: "!text-[14px] font-bold !text-destructive",
    alert: "!rounded-xl !border-2 !border-solid !border-destructive !bg-destructive/10 px-4 py-3 !shadow-none",
    alertText: "!text-[15px] font-bold !text-foreground",
    alertIcon: "!text-destructive",
    formFieldInput: `min-h-12 px-4 text-[16px] placeholder:text-muted-foreground ${FIELD}`,
    formButtonPrimary:
      "min-h-12 !rounded-2xl !border-2 !border-solid !border-foreground !bg-primary !bg-none text-[16px] font-extrabold !text-primary-foreground !shadow-ledge-sm transition-[transform,box-shadow] after:!hidden hover:translate-y-0.5 hover:!shadow-ledge-press active:translate-y-[3px] active:!shadow-none",
    identityPreview: "!m-0 !justify-start !p-0",
    identityPreviewText: "text-[16px] font-bold text-foreground",
    identityPreviewEditButton: LINK,
    formResendCodeLink: LINK,
    // The line for what is wrong is always there, as under the other fields.
    otpCodeField: "!w-full [&>div:not(:first-child)]:!min-h-[32px] [&>div:not(:first-child)]:!w-full",
    otpCodeFieldInputContainer: "!flex !w-full !justify-center",
    otpCodeFieldInputs: "!min-h-12",
    otpCodeFieldInput: `!min-h-12 !w-[42px] !text-[20px] font-bold ${FIELD}`,
    formFieldAction: LINK,
    alternativeMethods: "gap-3",
    alternativeMethodsBlockButton: BLOCK_BUTTON,
    alternativeMethodsBlockButtonText: "text-[16px] font-bold",
    footerActionLink: LINK,
    backLink: LINK,
  },
}

/**
 * On the steps that only Clerk can name (a code sent by e-mail, a new password) its own title takes
 * the place of the page's, in the same type.
 */
export function clerkAppearance(step: AuthStep, theme: "light" | "dark") {
  const own = step === "inside"
  return {
    ...appearance,
    // Clerk's check that this is a person, as wide as the form and in the site's theme.
    captcha: { theme, size: "flexible" as const },
    elements: {
      ...appearance.elements,
      header: own ? "!items-start !text-left gap-1.5" : "hidden",
      headerTitle: "!font-display !text-[28px] !leading-[1.12] !font-normal text-foreground md:!text-[32px]",
      headerSubtitle: "!text-[16px] !leading-normal text-muted-foreground",
    },
  }
}

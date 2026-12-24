/**
 * Clerk's forms in the look of the site (BRAND.md): ink outlines, a pink button to go on. The
 * colours are the tokens of src/globals.css, so they follow the theme. The `!`: Clerk's own styles
 * come later in the page, and draw the outlines as shadows.
 */
const FOCUS = "focus:!outline focus:!outline-[3px] focus:!outline-offset-2 focus:!outline-ring"
const FIELD = `!rounded-xl !border-2 !border-solid !border-foreground bg-card text-foreground !shadow-none ${FOCUS}`
const LINK = "font-bold text-link underline decoration-2 underline-offset-4 hover:text-link"
const BLOCK_BUTTON =
  "min-h-12 !rounded-xl !border-2 !border-solid !border-foreground bg-card text-[16px] font-bold text-foreground !shadow-none transition-colors hover:bg-accent"

export const clerkAppearance = {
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
    card: "bg-transparent shadow-none p-0 w-full gap-4",
    main: "w-full",
    headerTitle: "hidden",
    headerSubtitle: "hidden",
    // Clerk's own footer ("Secured by Clerk" / dev-mode notice) ships a dot-grid
    // background-image of its own - hide it entirely (our own "Não tem conta?" /
    // "Já tem conta?" links live outside this component).
    footer: "hidden",
    socialButtons: "gap-3",
    socialButtonsBlockButton: BLOCK_BUTTON,
    socialButtonsBlockButtonText: "text-foreground text-[16px] font-bold",
    // Ícones monocromáticos (GitHub) o Clerk desenha como máscara CSS, e aí o
    // background-color É a tinta -- o default dele é rgb(33,33,38), quase invisível
    // no tema escuro. Só o variante __github: o do Google é background-image colorido
    // e ganharia um bloco sólido atrás.
    socialButtonsProviderIcon__github: "bg-foreground",
    dividerRow: "my-1",
    dividerLine: "h-0.5 bg-border",
    dividerText: "px-3 text-[14px] font-bold text-muted-foreground",
    formFieldLabel: "text-[15px] font-bold text-foreground",
    formFieldInput: `min-h-12 px-4 text-[16px] placeholder:text-muted-foreground ${FIELD}`,
    formButtonPrimary:
      "min-h-12 !rounded-2xl !border-2 !border-solid !border-foreground !bg-primary !bg-none text-[16px] font-extrabold !text-primary-foreground !shadow-ledge-sm transition-[transform,box-shadow] after:!hidden hover:translate-y-0.5 hover:!shadow-ledge-press active:translate-y-[3px] active:!shadow-none",
    identityPreviewText: "text-foreground",
    identityPreviewEditButton: LINK,
    formResendCodeLink: LINK,
    otpCodeFieldInput: FIELD,
    formFieldAction: LINK,
    alternativeMethodsBlockButton: BLOCK_BUTTON,
  },
} as const

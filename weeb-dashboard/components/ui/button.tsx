import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[15px] font-bold transition-[transform,box-shadow,background-color] duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // As in components/landing/sticker.ts: ink outline, and on the solid ones an edge
        // underneath that gives way when pressed.
        default:
          "border-2 border-foreground bg-primary font-extrabold text-primary-foreground shadow-ledge-sm hover:translate-y-0.5 hover:shadow-ledge-press active:translate-y-[3px] active:shadow-none",
        destructive:
          "border-2 border-foreground bg-destructive font-extrabold text-destructive-foreground shadow-ledge-sm hover:translate-y-0.5 hover:shadow-ledge-press active:translate-y-[3px] active:shadow-none",
        outline: "border-2 border-foreground bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
        secondary: "border-2 border-foreground bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-link underline decoration-2 underline-offset-4",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-9 rounded-[10px] px-3 text-sm",
        lg: "h-12 rounded-2xl px-6 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    // Um <button> sem type dentro de um <form> vale como submit. Nenhum form existe
    // hoje, mas o primeiro que envolver qualquer um destes ganha submits acidentais
    // — e sao 78 usos deste componente. O default vem daqui em vez de ser repetido
    // em cada chamada; quem precisa de submit passa type explicitamente.
    // Com asChild o Slot repassa as props para o filho, que pode ser um <a>, onde
    // type nao existe — por isso so e injetado quando renderiza um button de fato.
    const typeProp = asChild ? (type !== undefined ? { type } : {}) : { type: type ?? "button" }
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...typeProp} {...props} />
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }

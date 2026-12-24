"use client"

import { ChevronDown } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useTranslations } from "@/i18n/use-translations"
import { usePluginLabels } from "@/lib/plugins/field-label"
import { cn } from "@/lib/utils"

export interface MissingField {
  plugin: string
  field: string
  label: string
  /** Says it all by itself, for what is not a plugin's field. */
  title?: string
}

interface MissingMenuProps {
  missing: MissingField[]
  onGo: (missing: MissingField) => void
  className?: string
}

/** How much is missing before the card can be saved; opens the list, and each item goes to its field. */
export function MissingMenu({ missing, onGo, className }: MissingMenuProps) {
  const t = useTranslations("wizard.editor")
  const { pluginName, fieldLabel } = usePluginLabels()
  if (missing.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-foreground bg-amber-300 px-3 text-[15px] font-bold text-[#14142b] hover:bg-amber-200",
          className
        )}
      >
        {t("missing", { count: missing.length })}
        <ChevronDown className="h-4 w-4" aria-hidden />
      </DropdownMenuTrigger>
      {/* The field it goes to takes the focus; giving it back to the button would undo that. */}
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => event.preventDefault()}
        className="w-72 max-w-[90vw]"
      >
        <DropdownMenuLabel className="text-[13px] font-bold text-muted-foreground">
          {t("missingTitle")}
        </DropdownMenuLabel>
        {missing.map((item) => (
          <DropdownMenuItem
            key={`${item.plugin}.${item.field}`}
            onSelect={() => onGo(item)}
            className="min-h-11 cursor-pointer flex-col items-start gap-0"
          >
            <span className="font-extrabold">{item.title ?? pluginName(item.plugin)}</span>
            {!item.title && (
              <span className="text-[14px] text-muted-foreground">{fieldLabel(item.plugin, item.field)}</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

"use client"

import { useTranslations } from "@/i18n/use-translations"
import type { ListVariable, Variable } from "@/lib/custom/variables"

/** `text`: what goes into the code; `caret`: where the cursor is left inside it. */
export type Insert = (text: string, caret?: number) => void

/** How many items a new loop draws. */
const LOOP_ITEMS = 5

/** Everything a drawing can write, with today's values; a press puts it in the code. */
export function VariableList({
  single,
  lists,
  onInsert,
}: {
  single: Variable[]
  lists: ListVariable[]
  onInsert: Insert
}) {
  const t = useTranslations("wizard.custom")

  const chip = ({ name, today, picture }: Variable) => (
    <li key={name} className="max-w-full">
      <Chip onPress={() => onInsert(`{{${name}}}`)}>
        <span className="font-mono font-bold">{name}</span>
        <span className="truncate text-muted-foreground">
          {picture ? t("adjust.image") : (today ?? t("adjust.empty"))}
        </span>
      </Chip>
    </li>
  )

  const loop = (name: string) => {
    const open = `{{#${name} ${LOOP_ITEMS}}}\n  `
    onInsert(`${open}\n{{/${name}}}`, open.length)
  }

  return (
    <section className="space-y-2.5">
      <div>
        <h3 className="text-[15px] font-extrabold">{t("code.variables")}</h3>
        <p className="text-[13px] leading-snug text-muted-foreground">{t("code.variablesNote")}</p>
      </div>
      <ul className="flex flex-wrap gap-2">{single.map(chip)}</ul>
      {lists.map((list) => (
        <div key={list.name} className="space-y-2 border-l-2 border-border pl-3">
          <Chip onPress={() => loop(list.name)}>
            <span className="font-mono font-bold">{`{{#${list.name}}}`}</span>
            <span className="text-muted-foreground">{list.count}</span>
          </Chip>
          <ul className="flex flex-wrap gap-2">{list.fields.map(chip)}</ul>
        </div>
      ))}
    </section>
  )
}

function Chip({ onPress, children }: { onPress: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      // The cursor stays in the code
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
      className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl border-2 border-border bg-card px-2.5 text-[13px] hover:border-foreground md:min-h-9"
    >
      {children}
    </button>
  )
}

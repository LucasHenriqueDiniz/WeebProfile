"use client"

/**
 * What is on the card, in the order it shows: the plugins and, under each, its sections. Both
 * can be dragged by the handle or moved with the arrows, which a keyboard needs, and each opens
 * what it is. The order of the plugins is `pluginsOrder`; that of the sections is the plugin's
 * own `sections`, which every plugin draws as it comes.
 */

import { Reorder, useDragControls, type DragControls } from "framer-motion"
import { ArrowDown, ArrowUp, GripVertical, Plus, X } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "@/i18n/navigation"
import { useTranslations } from "@/i18n/use-translations"
import { BUTTON_SECONDARY_SM, TILE } from "@/components/landing/sticker"
import { CATEGORY_STYLE } from "@/lib/landing/category-style"
import { getPluginIcon } from "@/lib/plugin-icons"
import { pluginMeta, usePluginText } from "@/lib/plugins/use-plugin-text"
import { cn } from "@/lib/utils"
import { selectPluginsWithSections } from "@/stores/wizard-selectors"
import { useWizardStore } from "@/stores/wizard-store"
import { hasOptions } from "./SectionOptionsForm"
import type { PluginWorkspace } from "./usePluginWorkspace"

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

interface OutlineProps {
  workspace: PluginWorkspace
  /** In the narrow column of a wide screen: the buttons of a row wait for the pointer. */
  compact?: boolean
}

export function CardOutline({ workspace, compact = false }: OutlineProps) {
  const t = useTranslations("wizard.editor")
  const { plugins, pluginsOrder, view, setSections } = workspace
  const reorderPlugins = useWizardStore((state) => state.reorderPlugins)
  const onCard = selectPluginsWithSections({ plugins, pluginsOrder })

  // The order also keeps the plugins that are off, which are not listed: they stay after.
  const reorder = (visible: string[]) =>
    reorderPlugins([...visible, ...pluginsOrder.filter((plugin) => !visible.includes(plugin))])

  if (onCard.length === 0) {
    return (
      <div className={cn("space-y-3 text-[15px] text-muted-foreground", compact ? "p-4" : "p-5")}>
        <p>{t("empty")}</p>
        {!compact && (
          <button type="button" onClick={() => view.open(null)} className={BUTTON_SECONDARY_SM}>
            <Plus className="h-4 w-4" strokeWidth={3} aria-hidden />
            {t("emptyAdd")}
          </button>
        )}
        {[
          { href: "/templates", label: t("fromTemplate") },
          { href: "/dashboard/new/repository", label: t("repositoryCard") },
        ].map(({ href, label }) => (
          <p key={href}>
            <Link href={href} className="font-bold text-link underline decoration-2 underline-offset-4">
              {label}
            </Link>
          </p>
        ))}
      </div>
    )
  }

  return (
    <Reorder.Group
      axis="y"
      values={onCard}
      onReorder={reorder}
      className={cn("space-y-3", compact ? "p-3" : "p-4 lg:p-5")}
    >
      {onCard.map((plugin, index) => (
        <PluginBlock
          key={plugin}
          plugin={plugin}
          index={index}
          total={onCard.length}
          compact={compact}
          workspace={workspace}
          onMove={(to) => reorder(moveItem(onCard, index, to))}
          onReorderSections={(sections) => setSections(plugin, sections)}
        />
      ))}
    </Reorder.Group>
  )
}

interface PluginBlockProps extends OutlineProps {
  plugin: string
  index: number
  total: number
  onMove: (to: number) => void
  onReorderSections: (sections: string[]) => void
}

function PluginBlock({ plugin, index, total, compact, workspace, onMove, onReorderSections }: PluginBlockProps) {
  const t = useTranslations("wizard.editor")
  const { pluginName } = usePluginText()
  const controls = useDragControls()
  const { view, missingConfigs, setSections } = workspace
  const sections = workspace.plugins[plugin]?.sections ?? []
  const category = pluginMeta(plugin)?.category
  const Icon = getPluginIcon(plugin)
  const name = pluginName(plugin)
  const missing = missingConfigs.some((item) => item.plugin === plugin)
  const open = view.activeTab === "plugins" && view.selectedPlugin === plugin

  return (
    <Reorder.Item
      value={plugin}
      dragListener={false}
      dragControls={controls}
      className="overflow-hidden rounded-2xl border-2 border-foreground bg-card"
    >
      <Row
        name={name}
        controls={controls}
        compact={compact}
        index={index}
        total={total}
        current={open && !view.selectedSection}
        onOpen={() => view.open(plugin)}
        onMove={onMove}
        onRemove={() => setSections(plugin, [])}
        className={cn("text-[15px] font-extrabold", category && CATEGORY_STYLE[category].page)}
      >
        <span className={cn(TILE, "h-7 w-7 rounded-lg", category && CATEGORY_STYLE[category].sticker)}>
          {Icon ? <Icon className="h-4 w-4" /> : null}
        </span>
        <span className="min-w-0 flex-1 truncate">{name}</span>
        {missing && (
          <span
            role="img"
            aria-label={t("rowMissing")}
            title={t("rowMissing")}
            className="h-3 w-3 flex-none rounded-full border-2 border-foreground bg-amber-400"
          />
        )}
      </Row>
      <Reorder.Group axis="y" values={sections} onReorder={onReorderSections} className="border-t-2 border-foreground">
        {sections.map((section, sectionIndex) => (
          <SectionRow
            key={section}
            plugin={plugin}
            section={section}
            index={sectionIndex}
            total={sections.length}
            compact={compact}
            workspace={workspace}
            onMove={(to) => onReorderSections(moveItem(sections, sectionIndex, to))}
          />
        ))}
      </Reorder.Group>
    </Reorder.Item>
  )
}

interface SectionRowProps extends OutlineProps {
  plugin: string
  section: string
  index: number
  total: number
  onMove: (to: number) => void
}

function SectionRow({ plugin, section, index, total, compact, workspace, onMove }: SectionRowProps) {
  const { sectionName } = usePluginText()
  const controls = useDragControls()
  const { view, toggleSection } = workspace
  const name = sectionName(plugin, section)

  return (
    <Reorder.Item
      value={section}
      dragListener={false}
      dragControls={controls}
      className="border-b border-border bg-card last:border-b-0"
    >
      <Row
        name={name}
        controls={controls}
        compact={compact}
        index={index}
        total={total}
        current={view.activeTab === "plugins" && view.selectedPlugin === plugin && view.selectedSection === section}
        onOpen={() => view.open(plugin, hasOptions(plugin, section) ? section : null)}
        onMove={onMove}
        onRemove={() => toggleSection(plugin, section)}
        className="text-[14px]"
      >
        <span className="min-w-0 flex-1 truncate">{name}</span>
      </Row>
    </Reorder.Item>
  )
}

interface RowProps {
  name: string
  controls: DragControls
  compact?: boolean
  index: number
  total: number
  /** What is open in the editor. */
  current: boolean
  onOpen: () => void
  onMove: (to: number) => void
  onRemove: () => void
  className?: string
  children: ReactNode
}

const ROW_BUTTON =
  "flex flex-none items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-30"

function Row({
  name,
  controls,
  compact,
  index,
  total,
  current,
  onOpen,
  onMove,
  onRemove,
  className,
  children,
}: RowProps) {
  const t = useTranslations("wizard.editor")
  const button = cn(ROW_BUTTON, compact ? "h-8 w-7" : "h-11 w-9")

  return (
    <div
      className={cn(
        "group relative flex items-center",
        compact ? "min-h-10" : "min-h-12",
        className,
        current && "bg-cyan-300 text-[#14142b]"
      )}
    >
      {/* Dragging is the pointer's way; the arrows are everyone's. */}
      <span
        aria-hidden
        onPointerDown={(event) => controls.start(event)}
        className="flex w-7 flex-none cursor-grab touch-none items-center justify-center self-stretch text-muted-foreground active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </span>
      <button
        type="button"
        onClick={onOpen}
        aria-current={current || undefined}
        className="flex min-w-0 flex-1 items-center gap-2 self-stretch pr-2 text-left"
      >
        {children}
      </button>
      <span
        className={cn(
          "flex flex-none items-center pr-1",
          compact &&
            "absolute inset-y-0 right-0 bg-card pl-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100"
        )}
      >
        <button
          type="button"
          className={button}
          disabled={index === 0}
          onClick={() => onMove(index - 1)}
          aria-label={t("moveUp", { name })}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <button
          type="button"
          className={button}
          disabled={index === total - 1}
          onClick={() => onMove(index + 1)}
          aria-label={t("moveDown", { name })}
        >
          <ArrowDown className="h-4 w-4" />
        </button>
        <button type="button" className={button} onClick={onRemove} aria-label={t("removeSection", { name })}>
          <X className="h-4 w-4" />
        </button>
      </span>
    </div>
  )
}

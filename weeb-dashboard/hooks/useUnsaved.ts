import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { useTranslations } from "@/i18n/use-translations"
import { followCard, forgetUnsaved, NEW_PROFILE, NEW_REPOSITORY, textOf, unsavedCard, type Editor } from "@/lib/unsaved"

/**
 * Keeps what is changed in an editor and not saved, says so when the person leaves, and offers it
 * when the card is opened again. `editor` is null until its store has the card as it is saved.
 */
export function useUnsaved(id: string, editor: Editor | null, { offer = true }: { offer?: boolean } = {}) {
  const { toast } = useToast()
  const t = useTranslations("wizard.resumeDialog")
  /** The card as it is saved, and what was left of a visit before until the person decides. */
  const [opened, setOpened] = useState<{ saved: string; left: object | null } | null>(null)
  // Another one opens the editor again: it reads some of the card only once.
  const [round, setRound] = useState(0)

  useLayoutEffect(() => {
    if (!editor) return setOpened(null)
    const saved = textOf(editor)
    const left = offer ? unsavedCard(id) : null
    const same = JSON.stringify(left) === saved
    if (left && same) forgetUnsaved(id)
    setOpened({ saved, left: same ? null : left })
    // Decided once, when the editor opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, editor])

  const say = useRef(() => {})
  useEffect(() => {
    say.current = () =>
      void toast({
        title: t("kept.title"),
        description: t(id === NEW_PROFILE || id === NEW_REPOSITORY ? "kept.new" : "kept.saved"),
      })
  })

  useEffect(() => {
    if (!editor || !opened || opened.left) return
    const stop = followCard(id, editor, opened.saved)
    return () => {
      if (stop()) say.current()
    }
  }, [id, editor, opened])

  return {
    offered: !!opened?.left,
    round,
    resume: () => {
      if (!editor || !opened?.left) return
      editor.resume(opened.left)
      setOpened({ ...opened, left: null })
      setRound((last) => last + 1)
    },
    discard: () => {
      forgetUnsaved(id)
      if (opened) setOpened({ ...opened, left: null })
    },
  }
}

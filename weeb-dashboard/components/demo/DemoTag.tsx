import { useState } from "react"
import { FlaskConical } from "lucide-react"
import { demoState, type DemoState } from "@/lib/demo/session"

const STATES: { id: DemoState; label: string }[] = [
  { id: "empty", label: "Conta nova, sem cards" },
  { id: "cards", label: "Conta com 5 cards" },
]

/**
 * The switch of the demonstration, on preview deploys only (`__DEMO__`). In Portuguese alone:
 * it is for the owner to review the panel, and no visitor of the site gets it.
 */
export function DemoTag() {
  const [open, setOpen] = useState(false)
  const current = demoState()

  return (
    <div id="demo-tag" className="fixed bottom-20 left-2 z-[60] font-body text-[13px] md:bottom-2">
      {open && (
        <div className="mb-2 w-60 rounded-xl border-2 border-foreground bg-card p-2 text-foreground shadow-lg">
          <p className="px-2 pb-1.5 pt-1 text-[12px] text-muted-foreground">
            Dados inventados. Nada aqui é salvo no site de verdade.
          </p>
          {STATES.map((state) => (
            <a
              key={state.id}
              href={`/dashboard?demo=${state.id}`}
              aria-current={state.id === current ? "true" : undefined}
              className="flex min-h-11 items-center rounded-lg px-2 font-semibold hover:bg-accent aria-[current]:bg-accent"
            >
              {state.label}
            </a>
          ))}
          {current && (
            <a href="/?demo=off" className="flex min-h-11 items-center rounded-lg px-2 font-semibold hover:bg-accent">
              Sair da demonstração
            </a>
          )}
        </div>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-foreground bg-amber-300 px-3 font-bold text-slate-950"
      >
        <FlaskConical className="h-4 w-4" aria-hidden />
        Demonstração
      </button>
    </div>
  )
}

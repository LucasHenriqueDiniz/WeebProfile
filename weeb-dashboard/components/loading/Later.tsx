import { Component, lazy, Suspense, type ComponentType, type ReactNode } from "react"
import { partOnTheWay } from "@/lib/loading/parts"
import { cn } from "@/lib/utils"
import { loadingText } from "./loading-text"

/**
 * A component whose code is asked for along with the page, without the page waiting for it.
 * It is drawn inside a `Later`.
 */
export function alongside<Props>(code: Promise<ComponentType<Props>>) {
  // Its failure is told where the component would be, and nothing else happens.
  partOnTheWay(code)
  return lazy(() => code.then((component) => ({ default: component as ComponentType<any> }))) as ComponentType<Props>
}

interface LaterProps {
  /** What is in its place until it arrives. */
  waiting: ReactNode
  /** Of the text that says it did not. */
  className?: string
  children: ReactNode
}

/** The place of a part that arrives after the page. If it never does, the rest of the page stays. */
export class Later extends Component<LaterProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    const { waiting, className, children } = this.props
    if (!this.state.failed) return <Suspense fallback={waiting}>{children}</Suspense>
    return (
      <p role="alert" className={cn("text-[15px] leading-snug", className)}>
        {loadingText().partFailed}
      </p>
    )
  }
}

"use client"

import React, { Component, ReactNode } from "react"
import { useTranslations } from "@/i18n/use-translations"

interface PluginErrorBoundaryProps {
  pluginName: string
  children?: ReactNode
  /**
   * A failure the plugin reported as data (`_error`) rather than by throwing. Shown
   * with the same fallback as a render error, the way the generator turns `_error`
   * into its own error box.
   */
  reportedError?: string
}

interface PluginErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

/**
 * Error Boundary for individual plugin rendering
 *
 * If a plugin fails to render, this boundary catches the error
 * and displays a fallback UI instead of crashing the entire preview.
 */
export class PluginErrorBoundary extends Component<PluginErrorBoundaryProps, PluginErrorBoundaryState> {
  constructor(props: PluginErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): PluginErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`Plugin ${this.props.pluginName} failed to render:`, error, errorInfo)
  }

  // Another drawing of the plugin, after an option changed: it gets its own chance.
  componentDidUpdate(previous: PluginErrorBoundaryProps) {
    if (this.state.hasError && previous.children !== this.props.children) this.handleRetry()
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    const { reportedError } = this.props
    const message = this.state.error?.message ?? reportedError
    if (this.state.hasError || reportedError) {
      return (
        <PluginFailure
          pluginName={this.props.pluginName}
          message={this.state.error || reportedError ? message : undefined}
          // Retrying re-renders the children; a reported error comes from the data and would only show again.
          onRetry={this.state.hasError ? this.handleRetry : undefined}
        />
      )
    }

    return this.props.children
  }
}

/** A function of its own because a class component cannot use the translation hook. */
function PluginFailure({
  pluginName,
  message,
  onRetry,
}: {
  pluginName: string
  message?: string
  onRetry?: () => void
}) {
  const t = useTranslations("wizard.preview")
  return (
    <div className="p-4 border border-red-200 dark:border-red-800 rounded-lg bg-red-50 dark:bg-red-950/20">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
            {t("pluginFailed", { plugin: pluginName })}
          </h3>
          {message !== undefined && (
            <p className="mt-1 text-[13px] text-red-700 dark:text-red-300">{message || t("unknownError")}</p>
          )}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 min-h-9 text-[14px] font-bold text-red-700 dark:text-red-300 hover:text-red-800 dark:hover:text-red-200 underline"
            >
              {t("retry")}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

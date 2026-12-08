import { Component } from 'react'
import {
  createErrorBoundaryState,
  deriveErrorStateFromError,
  retryErrorBoundaryState,
} from '../../state/errorBoundaryState.js'
import { GlowingButton } from './GlowingButton.jsx'
import './ModuleErrorBoundary.css'

/**
 * Scoped React Error Boundary for workspace module & visualization content.
 * Reset automatically on module/mode/dimension switch via `key` prop in parent,
 * or manually via the Retry button while keeping shared matrix state intact.
 */
export class ModuleErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = createErrorBoundaryState()
    this.handleRetry = this.handleRetry.bind(this)
  }

  static getDerivedStateFromError() {
    return deriveErrorStateFromError()
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env?.DEV) {
      console.error('[DeterNova ModuleErrorBoundary]', {
        moduleId: this.props.moduleId,
        mode: this.props.mode,
        error,
        componentStack: errorInfo?.componentStack,
      })
    }
    if (typeof this.props.onErrorCaptured === 'function') {
      this.props.onErrorCaptured(error, errorInfo)
    }
  }

  handleRetry() {
    this.setState((prev) => retryErrorBoundaryState(prev))
  }

  render() {
    if (this.state.hasError) {
      const { moduleTitle, mode, onSwitchToMath } = this.props
      return (
        <div
          className="dn-error-boundary"
          role="alert"
          aria-live="assertive"
        >
          <div className="dn-error-boundary__head">
            <span className="dn-badge dn-badge--negative">
              RENDER RECOVERY
            </span>
            {mode === 'visualize' ? (
              <span className="dn-badge dn-badge--amber">
                Visualization Interrupted
              </span>
            ) : null}
          </div>

          <h2 className="dn-error-boundary__title">
            {moduleTitle || 'Module'} encountered an unexpected display error
          </h2>

          <p className="dn-error-boundary__body">
            Your active matrix entries remain safely preserved in shared
            workspace state. You can retry rendering this view, switch to
            Mathematical Mode, or select another module from the sidebar.
          </p>

          <div className="dn-error-boundary__actions">
            <GlowingButton
              variant="primary"
              size="sm"
              onClick={this.handleRetry}
            >
              Retry Module
            </GlowingButton>

            {mode === 'visualize' && typeof onSwitchToMath === 'function' ? (
              <GlowingButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  this.handleRetry()
                  onSwitchToMath()
                }}
              >
                Switch to Mathematical Mode
              </GlowingButton>
            ) : null}
          </div>
        </div>
      )
    }

    return (
      <div
        key={this.state.retryCounter}
        style={{ width: '100%' }}
      >
        {this.props.children}
      </div>
    )
  }
}

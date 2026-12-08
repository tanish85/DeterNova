/**
 * Pure error-boundary state transition helpers shared between
 * ModuleErrorBoundary.jsx and Node unit/regression tests.
 */

export function createErrorBoundaryState() {
  return {
    hasError: false,
    retryCounter: 0,
  }
}

export function deriveErrorStateFromError() {
  return {
    hasError: true,
  }
}

export function retryErrorBoundaryState(prev) {
  return {
    hasError: false,
    retryCounter: (prev?.retryCounter ?? 0) + 1,
  }
}

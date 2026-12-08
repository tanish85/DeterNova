import { useMemo, useReducer } from 'react'
import { getInvalidCells } from '../math/matrixUtils.js'
import { getDimensionCapabilities } from './studioConfig.js'
import { StudioContext } from './studioContextInstance.js'
import { initialStudioState, studioReducer } from './studioReducer.js'

export function StudioProvider({ children }) {
  const [state, dispatch] = useReducer(studioReducer, initialStudioState)

  const capabilities = useMemo(
    () => getDimensionCapabilities(state.dimensions),
    [state.dimensions]
  )

  const invalidCells = useMemo(
    () => getInvalidCells(state.cellErrors, state.draftMatrix),
    [state.cellErrors, state.draftMatrix]
  )

  const hasValidationErrors = invalidCells.length > 0
  const isMatrixValid = !hasValidationErrors

  // Null when any draft cell is invalid/empty so future calculations cannot
  // silently consume stale canonical numbers.
  const computableMatrix = useMemo(
    () => (isMatrixValid ? state.matrix : null),
    [isMatrixValid, state.matrix]
  )

  const value = useMemo(
    () => ({
      state,
      capabilities,
      invalidCells,
      hasValidationErrors,
      isMatrixValid,
      computableMatrix,
      navigateTo: (view) => dispatch({ type: 'NAVIGATE', view }),
      enterWorkspaceWithSize: ({ rows, cols, preset }) =>
        dispatch({ type: 'ENTER_WORKSPACE_WITH_SIZE', rows, cols, preset }),
      resizeMatrix: (rows, cols) =>
        dispatch({ type: 'RESIZE_MATRIX', rows, cols }),
      updateMatrixCell: (row, col, rawValue) =>
        dispatch({ type: 'UPDATE_MATRIX_CELL', row, col, rawValue }),
      commitMatrixCell: (row, col) =>
        dispatch({ type: 'COMMIT_MATRIX_CELL', row, col }),
      revertMatrixCell: (row, col) =>
        dispatch({ type: 'REVERT_MATRIX_CELL', row, col }),
      applyMatrixPreset: (presetId) =>
        dispatch({ type: 'APPLY_MATRIX_PRESET', presetId }),
      resetMatrix: () => dispatch({ type: 'RESET_MATRIX' }),
      setMatrix: (matrix) => dispatch({ type: 'SET_MATRIX', matrix }),
      setActiveModule: (moduleId) => dispatch({ type: 'SET_MODULE', moduleId }),
      setMode: (mode) => dispatch({ type: 'SET_MODE', mode }),
    }),
    [
      state,
      capabilities,
      invalidCells,
      hasValidationErrors,
      isMatrixValid,
      computableMatrix,
    ]
  )

  return (
    <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
  )
}

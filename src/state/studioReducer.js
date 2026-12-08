import { generatePresetMatrix } from '../math/matrixPresets.js'
import {
  clampDimension,
  createEmptyErrorGrid,
  formatNumberForDraft,
  matrixToDraft,
  parseMatrixInput,
  resizeDraftState,
  resizeMatrix,
} from '../math/matrixUtils.js'
import {
  MAX_DIMENSION,
  MIN_DIMENSION,
  createPlaceholderMatrix,
  getDimensionCapabilities,
} from './studioConfig.js'

const initialMatrix = createPlaceholderMatrix(2, 2)

export const initialStudioState = {
  view: 'landing', // 'landing' | 'size-select' | 'workspace'
  sizePreset: '2x2', // '2x2' | '3x3' | 'custom'
  dimensions: { rows: 2, cols: 2 },
  matrix: initialMatrix,
  draftMatrix: matrixToDraft(initialMatrix),
  cellErrors: createEmptyErrorGrid(2, 2),
  hasUserEdited: false,
  activeModule: 'determinants',
  mode: 'visualize', // 'visualize' | 'math'
}

function resolveSizePreset(rows, cols) {
  if (rows === 2 && cols === 2) return '2x2'
  if (rows === 3 && cols === 3) return '3x3'
  return 'custom'
}

export function studioReducer(state, action) {
  switch (action.type) {
    case 'NAVIGATE': {
      return {
        ...state,
        view: action.view,
      }
    }

    case 'ENTER_WORKSPACE_WITH_SIZE': {
      const rows = clampDimension(action.rows)
      const cols = clampDimension(action.cols)
      const capabilities = getDimensionCapabilities({ rows, cols })
      const dimensionsChanged =
        state.dimensions.rows !== rows || state.dimensions.cols !== cols

      let nextMatrix = state.matrix
      let nextDraft = state.draftMatrix
      let nextErrors = state.cellErrors

      if (dimensionsChanged) {
        if (state.hasUserEdited) {
          nextMatrix = resizeMatrix(state.matrix, rows, cols)
          const resizedDraft = resizeDraftState(
            state.draftMatrix,
            state.cellErrors,
            rows,
            cols
          )
          nextDraft = resizedDraft.draftMatrix
          nextErrors = resizedDraft.cellErrors
        } else {
          nextMatrix = createPlaceholderMatrix(rows, cols)
          nextDraft = matrixToDraft(nextMatrix)
          nextErrors = createEmptyErrorGrid(rows, cols)
        }
      }

      return {
        ...state,
        view: 'workspace',
        sizePreset: resolveSizePreset(rows, cols),
        dimensions: { rows, cols },
        matrix: nextMatrix,
        draftMatrix: nextDraft,
        cellErrors: nextErrors,
        mode: capabilities.canVisualize ? state.mode : 'math',
      }
    }

    case 'RESIZE_MATRIX': {
      const rows = clampDimension(action.rows)
      const cols = clampDimension(action.cols)
      const capabilities = getDimensionCapabilities({ rows, cols })

      if (state.dimensions.rows === rows && state.dimensions.cols === cols) {
        return state
      }

      const nextMatrix = resizeMatrix(state.matrix, rows, cols)
      const { draftMatrix, cellErrors } = resizeDraftState(
        state.draftMatrix,
        state.cellErrors,
        rows,
        cols
      )

      return {
        ...state,
        sizePreset: resolveSizePreset(rows, cols),
        dimensions: { rows, cols },
        matrix: nextMatrix,
        draftMatrix,
        cellErrors,
        hasUserEdited: true,
        mode: capabilities.canVisualize ? state.mode : 'math',
      }
    }

    case 'UPDATE_MATRIX_CELL': {
      const { row, col, rawValue } = action
      if (
        row < 0 ||
        row >= state.dimensions.rows ||
        col < 0 ||
        col >= state.dimensions.cols
      ) {
        return state
      }

      const parsed = parseMatrixInput(rawValue)

      const nextDraft = state.draftMatrix.map((r, rIdx) =>
        rIdx === row
          ? r.map((cell, cIdx) => (cIdx === col ? rawValue : cell))
          : r
      )

      const nextErrors = state.cellErrors.map((r, rIdx) =>
        rIdx === row
          ? r.map((err, cIdx) => (cIdx === col ? parsed.error : err))
          : r
      )

      const nextMatrix = parsed.isValid
        ? state.matrix.map((r, rIdx) =>
            rIdx === row
              ? r.map((val, cIdx) => (cIdx === col ? parsed.value : val))
              : r
          )
        : state.matrix

      return {
        ...state,
        matrix: nextMatrix,
        draftMatrix: nextDraft,
        cellErrors: nextErrors,
        hasUserEdited: true,
      }
    }

    case 'COMMIT_MATRIX_CELL': {
      const { row, col } = action
      if (
        row < 0 ||
        row >= state.dimensions.rows ||
        col < 0 ||
        col >= state.dimensions.cols
      ) {
        return state
      }

      const rawValue = state.draftMatrix[row]?.[col] ?? ''
      const parsed = parseMatrixInput(rawValue)
      if (!parsed.isValid) {
        return state
      }

      const formatted = formatNumberForDraft(parsed.value)
      if (formatted === rawValue) {
        return state
      }

      const nextDraft = state.draftMatrix.map((r, rIdx) =>
        rIdx === row
          ? r.map((cell, cIdx) => (cIdx === col ? formatted : cell))
          : r
      )

      return {
        ...state,
        draftMatrix: nextDraft,
      }
    }

    case 'REVERT_MATRIX_CELL': {
      const { row, col } = action
      if (
        row < 0 ||
        row >= state.dimensions.rows ||
        col < 0 ||
        col >= state.dimensions.cols
      ) {
        return state
      }

      const fallback = formatNumberForDraft(state.matrix[row][col])
      const nextDraft = state.draftMatrix.map((r, rIdx) =>
        rIdx === row
          ? r.map((cell, cIdx) => (cIdx === col ? fallback : cell))
          : r
      )
      const nextErrors = state.cellErrors.map((r, rIdx) =>
        rIdx === row
          ? r.map((err, cIdx) => (cIdx === col ? null : err))
          : r
      )

      return {
        ...state,
        draftMatrix: nextDraft,
        cellErrors: nextErrors,
      }
    }

    case 'APPLY_MATRIX_PRESET': {
      const { rows, cols } = state.dimensions
      const presetMatrix = generatePresetMatrix(action.presetId, rows, cols)
      if (!presetMatrix) {
        return state
      }

      return {
        ...state,
        matrix: presetMatrix,
        draftMatrix: matrixToDraft(presetMatrix),
        cellErrors: createEmptyErrorGrid(rows, cols),
        hasUserEdited: true,
      }
    }

    case 'RESET_MATRIX': {
      const { rows, cols } = state.dimensions
      const reset = createPlaceholderMatrix(rows, cols)

      return {
        ...state,
        matrix: reset,
        draftMatrix: matrixToDraft(reset),
        cellErrors: createEmptyErrorGrid(rows, cols),
        hasUserEdited: false,
      }
    }

    case 'SET_MATRIX': {
      const nextRaw = action.matrix
      if (!Array.isArray(nextRaw)) {
        return state
      }

      const rows = nextRaw.length
      if (rows < MIN_DIMENSION || rows > MAX_DIMENSION) {
        return state
      }

      if (!Array.isArray(nextRaw[0])) {
        return state
      }

      const cols = nextRaw[0].length
      if (cols < MIN_DIMENSION || cols > MAX_DIMENSION) {
        return state
      }

      for (let r = 0; r < rows; r += 1) {
        const row = nextRaw[r]
        if (!Array.isArray(row) || row.length !== cols) {
          return state
        }
        for (let c = 0; c < cols; c += 1) {
          const val = row[c]
          if (typeof val !== 'number' || !Number.isFinite(val)) {
            return state
          }
        }
      }

      const nextMatrix = nextRaw.map((row) =>
        row.map((val) => (Object.is(val, -0) || val === 0 ? 0 : val))
      )
      const capabilities = getDimensionCapabilities({ rows, cols })

      return {
        ...state,
        dimensions: { rows, cols },
        sizePreset: resolveSizePreset(rows, cols),
        matrix: nextMatrix,
        draftMatrix: matrixToDraft(nextMatrix),
        cellErrors: createEmptyErrorGrid(rows, cols),
        hasUserEdited: true,
        mode: capabilities.canVisualize ? state.mode : 'math',
      }
    }

    case 'SET_MODULE': {
      return {
        ...state,
        activeModule: action.moduleId,
      }
    }

    case 'SET_MODE': {
      return {
        ...state,
        mode: action.mode,
      }
    }

    default:
      return state
  }
}

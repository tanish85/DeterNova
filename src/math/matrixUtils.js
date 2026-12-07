import { MAX_DIMENSION, MIN_DIMENSION } from '../state/studioConfig.js'

const MAX_ABS_VALUE = 1e12

const COMPLETE_NUMBER_REGEX =
  /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/

const INCOMPLETE_SIGN_OR_DOT_REGEX = /^[+-]?\.?$/
const INCOMPLETE_EXPONENT_REGEX =
  /^[+-]?(?:\d+\.?\d*|\.\d+)[eE][+-]?$/

export function clampDimension(
  value,
  min = MIN_DIMENSION,
  max = MAX_DIMENSION
) {
  const num = Number(value)
  if (!Number.isFinite(num)) return min
  return Math.max(min, Math.min(max, Math.round(num)))
}

/**
 * Formats a finite numeric value into a draft string guaranteed to
 * round-trip cleanly through parseMatrixInput (including scientific notation).
 */
export function formatNumberForDraft(value) {
  if (!Number.isFinite(value)) return '0'
  const normalized = Object.is(value, -0) || value === 0 ? 0 : value
  return String(normalized)
}

/**
 * Validates and parses a raw cell input string.
 * Supports integers, decimals, negatives, zero, and scientific notation.
 * Never silently converts empty or invalid inputs into 0.
 */
export function parseMatrixInput(rawValue) {
  const trimmed = String(rawValue ?? '').trim()

  if (trimmed === '') {
    return {
      isValid: false,
      isIncomplete: true,
      value: null,
      error: 'Cell cannot be empty',
    }
  }

  if (
    INCOMPLETE_SIGN_OR_DOT_REGEX.test(trimmed) ||
    INCOMPLETE_EXPONENT_REGEX.test(trimmed)
  ) {
    return {
      isValid: false,
      isIncomplete: true,
      value: null,
      error: 'Finish entering a number',
    }
  }

  if (!COMPLETE_NUMBER_REGEX.test(trimmed)) {
    return {
      isValid: false,
      isIncomplete: false,
      value: null,
      error: 'Enter a valid real number',
    }
  }

  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) {
    return {
      isValid: false,
      isIncomplete: false,
      value: null,
      error: 'Number overflows finite precision',
    }
  }

  if (Math.abs(parsed) > MAX_ABS_VALUE) {
    return {
      isValid: false,
      isIncomplete: false,
      value: null,
      error: 'Magnitude exceeds ±1e12 limit',
    }
  }

  const normalized = Object.is(parsed, -0) || parsed === 0 ? 0 : parsed

  return {
    isValid: true,
    isIncomplete: false,
    value: normalized,
    error: null,
  }
}

export function matrixToDraft(matrix) {
  return matrix.map((row) => row.map((val) => formatNumberForDraft(val)))
}

export function createEmptyErrorGrid(rows, cols) {
  const safeRows = clampDimension(rows)
  const safeCols = clampDimension(cols)
  return Array.from({ length: safeRows }, () =>
    Array.from({ length: safeCols }, () => null)
  )
}

/**
 * Resizes canonical numeric matrix immutably:
 * - Preserves overlapping values within min(old, new) bounds
 * - Initializes newly added cells to 0
 * - Permanently discards cells outside new dimensions
 */
export function resizeMatrix(currentMatrix, newRows, newCols) {
  const safeRows = clampDimension(newRows)
  const safeCols = clampDimension(newCols)
  const oldRows = currentMatrix.length
  const oldCols = currentMatrix[0]?.length ?? 0

  return Array.from({ length: safeRows }, (_, r) =>
    Array.from({ length: safeCols }, (__, c) => {
      if (r < oldRows && c < oldCols) {
        return currentMatrix[r][c]
      }
      return 0
    })
  )
}

/**
 * Resizes draft string and cell error matrices in lockstep with resizeMatrix:
 * - Preserves overlapping drafts and errors
 * - Initializes newly added draft cells to '0' with null error
 * - Permanently discards removed drafts and errors
 */
export function resizeDraftState(
  currentDraft,
  currentErrors,
  newRows,
  newCols
) {
  const safeRows = clampDimension(newRows)
  const safeCols = clampDimension(newCols)
  const oldRows = currentDraft.length
  const oldCols = currentDraft[0]?.length ?? 0

  const draftMatrix = Array.from({ length: safeRows }, (_, r) =>
    Array.from({ length: safeCols }, (__, c) => {
      if (r < oldRows && c < oldCols) {
        return currentDraft[r][c]
      }
      return '0'
    })
  )

  const cellErrors = Array.from({ length: safeRows }, (_, r) =>
    Array.from({ length: safeCols }, (__, c) => {
      if (r < oldRows && c < oldCols) {
        return currentErrors[r]?.[c] ?? null
      }
      return null
    })
  )

  return { draftMatrix, cellErrors }
}

export function getInvalidCells(cellErrors, draftMatrix) {
  const invalid = []
  for (let r = 0; r < cellErrors.length; r += 1) {
    for (let c = 0; c < (cellErrors[r]?.length ?? 0); c += 1) {
      const error = cellErrors[r][c]
      if (error) {
        invalid.push({
          row: r,
          col: c,
          error,
          rawValue: draftMatrix[r]?.[c] ?? '',
        })
      }
    }
  }
  return invalid
}

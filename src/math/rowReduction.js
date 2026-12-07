import { normalizeSignedZero } from './numberFormat.js'

const DEFAULT_RELATIVE_TOLERANCE_FACTOR = 64
const DEFAULT_NEAR_ZERO_RELATIVE_BAND = 1e-10

function cloneMatrix(matrix) {
  return matrix.map((row) => row.map((value) => normalizeSignedZero(value)))
}

function validateInputMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    throw new Error('Matrix must be a non-empty 2D array.')
  }

  const rows = matrix.length
  const firstRow = matrix[0]
  if (!Array.isArray(firstRow) || firstRow.length === 0) {
    throw new Error('Matrix rows must be non-empty arrays.')
  }

  const cols = firstRow.length
  for (let r = 0; r < rows; r += 1) {
    if (!Array.isArray(matrix[r]) || matrix[r].length !== cols) {
      throw new Error('Matrix rows must all share the same column count.')
    }
    for (let c = 0; c < cols; c += 1) {
      const value = matrix[r][c]
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(`Invalid matrix entry at row ${r + 1}, column ${c + 1}.`)
      }
    }
  }

  return { rows, cols }
}

function computeRowInfinityNorms(matrix) {
  return matrix.map((row) => {
    let maxAbs = 0
    for (let c = 0; c < row.length; c += 1) {
      const absVal = Math.abs(row[c])
      if (absVal > maxAbs) {
        maxAbs = absVal
      }
    }
    return maxAbs
  })
}

function cleanResidualAroundZero(value, rowScale, zeroCutoff) {
  const normalized = normalizeSignedZero(value)
  if (normalized === 0) {
    return { value: 0, zeroed: false }
  }
  if (rowScale > 0 && Math.abs(normalized) <= zeroCutoff) {
    return { value: 0, zeroed: true }
  }
  return { value: normalized, zeroed: false }
}

/**
 * Computes Row Echelon Form (REF) and Reduced Row Echelon Form (RREF) via
 * Gaussian / Gauss-Jordan elimination with partial pivoting and per-row
 * scale-aware numerical tolerance diagnostics. Never mutates the input matrix.
 */
export function performRowReduction(matrix, options = {}) {
  const { rows, cols } = validateInputMatrix(matrix)
  const relativeToleranceFactor =
    typeof options.relativeToleranceFactor === 'number' && options.relativeToleranceFactor > 0
      ? options.relativeToleranceFactor
      : DEFAULT_RELATIVE_TOLERANCE_FACTOR
  const nearZeroRelativeBand =
    typeof options.nearZeroRelativeBand === 'number' && options.nearZeroRelativeBand > 0
      ? options.nearZeroRelativeBand
      : DEFAULT_NEAR_ZERO_RELATIVE_BAND

  const work = cloneMatrix(matrix)
  const initialRowScales = computeRowInfinityNorms(work)
  const maxMatrixNorm = initialRowScales.reduce((acc, s) => Math.max(acc, s), 0)
  const rowScales = [...initialRowScales]
  const rowPermutation = Array.from({ length: rows }, (_, idx) => idx)

  const dimScale = Math.max(rows, cols)
  const computeZeroCutoff = (scale) =>
    scale * Number.EPSILON * dimScale * relativeToleranceFactor

  const operations = []
  const pivotPositions = []

  let hasToleranceZeroing = false
  let hasSmallRelativePivot = false
  let numericalFailure = false
  let failureReason = null
  let refMatrix = null

  let pivotRow = 0

  for (let col = 0; col < cols && pivotRow < rows; col += 1) {
    let bestRow = pivotRow
    let bestAbs = Math.abs(work[pivotRow][col])

    for (let r = pivotRow + 1; r < rows; r += 1) {
      const candidateAbs = Math.abs(work[r][col])
      if (candidateAbs > bestAbs) {
        bestAbs = candidateAbs
        bestRow = r
      }
    }

    if (bestAbs === 0) {
      continue
    }

    const pivotRowScale = rowScales[bestRow] > 0 ? rowScales[bestRow] : maxMatrixNorm
    const pivotZeroCutoff = computeZeroCutoff(pivotRowScale)

    if (bestAbs <= pivotZeroCutoff) {
      hasToleranceZeroing = true
      const beforeMatrix = cloneMatrix(work)
      let modified = false
      for (let r = pivotRow; r < rows; r += 1) {
        if (work[r][col] !== 0) {
          work[r][col] = 0
          modified = true
        }
      }
      if (modified) {
        operations.push({
          phase: 'ref',
          operationType: 'tolerance-zero',
          sourceRow: null,
          targetRow: null,
          factor: null,
          pivotPosition: null,
          col,
          startRow: pivotRow,
          beforeMatrix,
          afterMatrix: cloneMatrix(work),
        })
      }
      continue
    }

    if (pivotRowScale > 0 && bestAbs / pivotRowScale <= nearZeroRelativeBand) {
      hasSmallRelativePivot = true
    }

    if (bestRow !== pivotRow) {
      const beforeMatrix = cloneMatrix(work)
      const tempRow = work[pivotRow]
      work[pivotRow] = work[bestRow]
      work[bestRow] = tempRow

      const tempScale = rowScales[pivotRow]
      rowScales[pivotRow] = rowScales[bestRow]
      rowScales[bestRow] = tempScale

      const tempPerm = rowPermutation[pivotRow]
      rowPermutation[pivotRow] = rowPermutation[bestRow]
      rowPermutation[bestRow] = tempPerm

      operations.push({
        phase: 'ref',
        operationType: 'swap',
        sourceRow: pivotRow,
        targetRow: bestRow,
        factor: null,
        pivotPosition: { row: pivotRow, col },
        beforeMatrix,
        afterMatrix: cloneMatrix(work),
      })
    }

    const currentPivotVal = work[pivotRow][col]
    const currentPivotPos = { row: pivotRow, col }
    pivotPositions.push(currentPivotPos)

    for (let r = pivotRow + 1; r < rows; r += 1) {
      const entry = work[r][col]
      if (entry === 0) {
        continue
      }

      const targetRowScale = rowScales[r] > 0 ? rowScales[r] : maxMatrixNorm
      const targetZeroCutoff = computeZeroCutoff(targetRowScale)
      if (Math.abs(entry) <= targetZeroCutoff) {
        hasToleranceZeroing = true
        const beforeMatrix = cloneMatrix(work)
        work[r][col] = 0
        operations.push({
          phase: 'ref',
          operationType: 'tolerance-zero',
          sourceRow: pivotRow,
          targetRow: r,
          factor: null,
          pivotPosition: currentPivotPos,
          col,
          beforeMatrix,
          afterMatrix: cloneMatrix(work),
        })
        continue
      }

      const factor = entry / currentPivotVal
      if (!Number.isFinite(factor)) {
        numericalFailure = true
        failureReason = `Non-finite elimination factor when eliminating row ${r + 1} with pivot row ${pivotRow + 1}.`
        operations.push({
          phase: 'ref',
          operationType: 'halt',
          sourceRow: pivotRow,
          targetRow: r,
          factor: null,
          pivotPosition: currentPivotPos,
          beforeMatrix: cloneMatrix(work),
          afterMatrix: cloneMatrix(work),
          failureReason,
        })
        break
      }

      const beforeMatrix = cloneMatrix(work)
      const nextRow = [...work[r]]
      nextRow[col] = 0

      let rowOverflowed = false
      for (let c = col + 1; c < cols; c += 1) {
        const product = factor * work[pivotRow][c]
        if (!Number.isFinite(product)) {
          rowOverflowed = true
          break
        }
        const diff = work[r][c] - product
        if (!Number.isFinite(diff)) {
          rowOverflowed = true
          break
        }
        const cleaned = cleanResidualAroundZero(diff, targetRowScale, targetZeroCutoff)
        if (cleaned.zeroed) {
          hasToleranceZeroing = true
        }
        nextRow[c] = cleaned.value
      }

      if (rowOverflowed) {
        numericalFailure = true
        failureReason = `Numerical overflow occurred updating row ${r + 1} during REF elimination.`
        operations.push({
          phase: 'ref',
          operationType: 'halt',
          sourceRow: pivotRow,
          targetRow: r,
          factor,
          pivotPosition: currentPivotPos,
          beforeMatrix,
          afterMatrix: beforeMatrix,
          failureReason,
        })
        break
      }

      work[r] = nextRow
      operations.push({
        phase: 'ref',
        operationType: 'replace',
        sourceRow: pivotRow,
        targetRow: r,
        factor,
        pivotPosition: currentPivotPos,
        beforeMatrix,
        afterMatrix: cloneMatrix(work),
      })
    }

    if (numericalFailure) {
      break
    }

    pivotRow += 1
  }

  refMatrix = cloneMatrix(work)

  if (!numericalFailure) {
    for (let pIdx = pivotPositions.length - 1; pIdx >= 0; pIdx -= 1) {
      const pPos = pivotPositions[pIdx]
      const pRow = pPos.row
      const pCol = pPos.col
      const pivotVal = work[pRow][pCol]

      if (pivotVal !== 1) {
        const invPivot = 1 / pivotVal
        if (!Number.isFinite(invPivot)) {
          numericalFailure = true
          failureReason = `Non-finite reciprocal while normalizing pivot at row ${pRow + 1}, column ${pCol + 1}.`
          operations.push({
            phase: 'rref',
            operationType: 'halt',
            sourceRow: pRow,
            targetRow: pRow,
            factor: null,
            pivotPosition: pPos,
            beforeMatrix: cloneMatrix(work),
            afterMatrix: cloneMatrix(work),
            failureReason,
          })
          break
        }

        const beforeMatrix = cloneMatrix(work)
        const scaledRow = [...work[pRow]]
        const pRowScale = rowScales[pRow] > 0 ? rowScales[pRow] : maxMatrixNorm
        const pZeroCutoff = computeZeroCutoff(pRowScale)

        let scaleOverflow = false
        for (let c = 0; c < cols; c += 1) {
          if (c === pCol) {
            scaledRow[c] = 1
          } else if (work[pRow][c] === 0) {
            scaledRow[c] = 0
          } else {
            const quotient = work[pRow][c] / pivotVal
            if (!Number.isFinite(quotient)) {
              scaleOverflow = true
              break
            }
            const scaledRatioCutoff =
              pRowScale > 0 && Math.abs(pivotVal) > 0
                ? (pZeroCutoff / Math.abs(pivotVal))
                : 0
            if (scaledRatioCutoff > 0 && Math.abs(quotient) <= scaledRatioCutoff) {
              hasToleranceZeroing = true
              scaledRow[c] = 0
            } else {
              scaledRow[c] = normalizeSignedZero(quotient)
            }
          }
        }

        if (scaleOverflow) {
          numericalFailure = true
          failureReason = `Numerical overflow occurred scaling row ${pRow + 1} to unit pivot.`
          operations.push({
            phase: 'rref',
            operationType: 'halt',
            sourceRow: pRow,
            targetRow: pRow,
            factor: invPivot,
            pivotPosition: pPos,
            beforeMatrix,
            afterMatrix: beforeMatrix,
            failureReason,
          })
          break
        }

        work[pRow] = scaledRow
        operations.push({
          phase: 'rref',
          operationType: 'scale',
          sourceRow: pRow,
          targetRow: pRow,
          factor: invPivot,
          divisor: pivotVal,
          pivotPosition: pPos,
          beforeMatrix,
          afterMatrix: cloneMatrix(work),
        })
      }

      for (let r = pRow - 1; r >= 0; r -= 1) {
        const entry = work[r][pCol]
        if (entry === 0) {
          continue
        }

        const factor = entry
        if (!Number.isFinite(factor)) {
          numericalFailure = true
          failureReason = `Non-finite entry encountered clearing above pivot (${pRow + 1}, ${pCol + 1}).`
          break
        }

        const beforeMatrix = cloneMatrix(work)
        const nextRow = [...work[r]]
        nextRow[pCol] = 0

        let backOverflow = false
        for (let c = pCol + 1; c < cols; c += 1) {
          const product = factor * work[pRow][c]
          if (!Number.isFinite(product)) {
            backOverflow = true
            break
          }
          const diff = work[r][c] - product
          if (!Number.isFinite(diff)) {
            backOverflow = true
            break
          }
          nextRow[c] = normalizeSignedZero(diff)
        }

        if (backOverflow) {
          numericalFailure = true
          failureReason = `Numerical overflow occurred clearing column ${pCol + 1} in row ${r + 1}.`
          operations.push({
            phase: 'rref',
            operationType: 'halt',
            sourceRow: pRow,
            targetRow: r,
            factor,
            pivotPosition: pPos,
            beforeMatrix,
            afterMatrix: beforeMatrix,
            failureReason,
          })
          break
        }

        work[r] = nextRow
        operations.push({
          phase: 'rref',
          operationType: 'replace',
          sourceRow: pRow,
          targetRow: r,
          factor,
          pivotPosition: pPos,
          beforeMatrix,
          afterMatrix: cloneMatrix(work),
        })
      }

      if (numericalFailure) {
        break
      }
    }
  }

  const rrefMatrix = cloneMatrix(work)

  return {
    rows,
    cols,
    originalMatrix: cloneMatrix(matrix),
    refMatrix,
    rrefMatrix,
    pivotPositions,
    rowPermutation,
    operations,
    hasToleranceZeroing,
    hasSmallRelativePivot,
    numericalFailure,
    failureReason,
    toleranceInfo: {
      relativeToleranceFactor,
      nearZeroRelativeBand,
      machineEpsilon: Number.EPSILON,
      maxMatrixNorm,
      initialRowScales,
    },
  }
}

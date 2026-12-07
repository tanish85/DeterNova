import { performRowReduction } from './rowReduction.js'

/**
 * Computes matrix rank, nullity, pivot/free column classifications,
 * linearly independent original row/column indices, and numerical reliability
 * diagnostics from shared row reduction.
 */
export function computeMatrixRank(matrix, options = {}) {
  const reduction = performRowReduction(matrix, options)
  const {
    rows,
    cols,
    pivotPositions,
    rowPermutation,
    hasToleranceZeroing,
    hasSmallRelativePivot,
    numericalFailure,
    failureReason,
  } = reduction

  const rank = pivotPositions.length
  const nullity = cols - rank
  const leftNullity = rows - rank

  const pivotColumns = pivotPositions.map((pos) => pos.col)
  const pivotColumnSet = new Set(pivotColumns)
  const freeColumns = []
  for (let c = 0; c < cols; c += 1) {
    if (!pivotColumnSet.has(c)) {
      freeColumns.push(c)
    }
  }

  const independentOriginalRows = pivotPositions.map((pos) => rowPermutation[pos.row])
  const independentOriginalColumns = [...pivotColumns]

  const isZeroMatrix = rank === 0 && !numericalFailure
  const isFullRowRank = !numericalFailure && rank === rows
  const isFullColumnRank = !numericalFailure && rank === cols
  const isFullRank = !numericalFailure && rank === Math.min(rows, cols)

  let reliabilityStatus = 'reliable'
  const reliabilityNotes = []

  if (numericalFailure) {
    reliabilityStatus = 'numerical-failure'
    reliabilityNotes.push(
      failureReason ||
        'Row reduction halted due to a non-finite intermediate value; rank is undetermined.'
    )
  } else {
    if (hasSmallRelativePivot) {
      reliabilityStatus = 'uncertain'
      reliabilityNotes.push(
        'One or more pivots are small relative to their initial row scale; floating-point cancellation may affect rank classification.'
      )
    }
    if (hasToleranceZeroing) {
      reliabilityStatus = 'uncertain'
      reliabilityNotes.push(
        'Near-zero residual entries within scale-aware machine-epsilon tolerance were treated as zero during elimination.'
      )
    }
    if (reliabilityNotes.length === 0) {
      reliabilityNotes.push(
        'Pivots are well-separated relative to initial row scales under IEEE-754 double-precision arithmetic.'
      )
    }
  }

  return {
    rows,
    cols,
    rank,
    nullity,
    leftNullity,
    isZeroMatrix,
    isFullRank,
    isFullRowRank,
    isFullColumnRank,
    pivotPositions,
    pivotColumns,
    freeColumns,
    independentOriginalRows,
    independentOriginalColumns,
    originalMatrix: reduction.originalMatrix,
    refMatrix: reduction.refMatrix,
    rrefMatrix: reduction.rrefMatrix,
    operations: reduction.operations,
    hasToleranceZeroing,
    hasSmallRelativePivot,
    numericalFailure,
    failureReason,
    reliabilityStatus,
    reliabilityNotes,
    toleranceInfo: reduction.toleranceInfo,
  }
}

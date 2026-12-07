import { formatMathNumber, normalizeSignedZero } from './numberFormat.js'

function formatRowRef(rowIndex) {
  return `R${rowIndex + 1}`
}

function buildReplaceNotation(targetRow, sourceRow, factor, phase) {
  const rTarget = formatRowRef(targetRow)
  const rSource = formatRowRef(sourceRow)

  if (phase === 'rref') {
    const absFactor = Math.abs(factor)
    const sign = factor >= 0 ? '-' : '+'
    if (absFactor === 1) {
      return `${rTarget} ← ${rTarget} ${sign} ${rSource}`
    }
    return `${rTarget} ← ${rTarget} ${sign} ${formatMathNumber(absFactor, 6)}·${rSource}`
  }

  const absFactor = Math.abs(factor)
  const sign = factor >= 0 ? '-' : '+'
  if (absFactor === 1) {
    return `${rTarget} ← ${rTarget} ${sign} ${rSource}`
  }
  return `${rTarget} ← ${rTarget} ${sign} (${formatMathNumber(absFactor, 6)})·${rSource}`
}

function buildHighlightsForOperation(op) {
  const highlights = []

  if (op.pivotPosition) {
    highlights.push({
      row: op.pivotPosition.row,
      col: op.pivotPosition.col,
      tone: 'cyan',
    })
  }

  if (op.operationType === 'swap') {
    const colCount = op.afterMatrix[0]?.length ?? 0
    for (let c = 0; c < colCount; c += 1) {
      if (!op.pivotPosition || c !== op.pivotPosition.col) {
        highlights.push({ row: op.sourceRow, col: c, tone: 'amber' })
        highlights.push({ row: op.targetRow, col: c, tone: 'soft-cyan' })
      }
    }
    return highlights
  }

  if (op.operationType === 'scale') {
    const colCount = op.afterMatrix[0]?.length ?? 0
    for (let c = 0; c < colCount; c += 1) {
      if (!op.pivotPosition || c !== op.pivotPosition.col) {
        highlights.push({ row: op.targetRow, col: c, tone: 'amber' })
      }
    }
    return highlights
  }

  if (op.operationType === 'replace') {
    const colCount = op.afterMatrix[0]?.length ?? 0
    for (let c = 0; c < colCount; c += 1) {
      if (op.pivotPosition && c === op.pivotPosition.col) {
        highlights.push({ row: op.targetRow, col: c, tone: 'coral' })
      } else {
        highlights.push({ row: op.targetRow, col: c, tone: 'amber' })
      }
    }
    return highlights
  }

  if (op.operationType === 'tolerance-zero') {
    if (op.targetRow !== null && op.targetRow !== undefined) {
      highlights.push({ row: op.targetRow, col: op.col, tone: 'warning' })
    } else if (typeof op.col === 'number') {
      const startRow = typeof op.startRow === 'number' ? op.startRow : 0
      for (let r = startRow; r < op.afterMatrix.length; r += 1) {
        highlights.push({ row: r, col: op.col, tone: 'warning' })
      }
    }
    return highlights
  }

  if (op.operationType === 'halt' && op.targetRow !== null && op.targetRow !== undefined) {
    const colCount = op.beforeMatrix[0]?.length ?? 0
    for (let c = 0; c < colCount; c += 1) {
      highlights.push({ row: op.targetRow, col: c, tone: 'coral' })
    }
  }

  return highlights
}

function buildOperationDetails(op) {
  if (op.operationType === 'swap') {
    const r1 = formatRowRef(op.sourceRow)
    const r2 = formatRowRef(op.targetRow)
    const pivotLabel = op.pivotPosition
      ? `column ${op.pivotPosition.col + 1}`
      : 'the current column'
    return {
      notation: `${r1} ↔ ${r2}`,
      explanation: `Swap ${r1} and ${r2} via partial pivoting to bring a larger-magnitude pivot into ${pivotLabel}.`,
    }
  }

  if (op.operationType === 'scale') {
    const rTarget = formatRowRef(op.targetRow)
    const divisor = op.divisor ?? (op.factor ? 1 / op.factor : 1)
    const cleanDivisor = normalizeSignedZero(divisor)
    return {
      notation: `${rTarget} ← ${rTarget} / ${formatMathNumber(cleanDivisor, 6)}`,
      explanation: `Scale ${rTarget} by 1 / (${formatMathNumber(cleanDivisor, 6)}) to normalize its leading entry to 1.`,
    }
  }

  if (op.operationType === 'replace') {
    const notation = buildReplaceNotation(op.targetRow, op.sourceRow, op.factor, op.phase)
    const rTarget = formatRowRef(op.targetRow)
    const rSource = formatRowRef(op.sourceRow)
    const colNum = op.pivotPosition ? op.pivotPosition.col + 1 : '?'
    const direction = op.phase === 'rref' ? 'above' : 'below'
    return {
      notation,
      explanation: `Eliminate entry in ${rTarget}, column ${colNum} (${direction} pivot ${rSource}) using ${formatMathNumber(op.factor, 6)} times ${rSource}.`,
    }
  }

  if (op.operationType === 'tolerance-zero') {
    if (op.targetRow !== null && op.targetRow !== undefined) {
      return {
        notation: `${formatRowRef(op.targetRow)}[${op.col + 1}] → 0 (tolerance)`,
        explanation: `Treat residual entry in ${formatRowRef(op.targetRow)}, column ${op.col + 1} as zero because its magnitude lies within scale-aware floating-point tolerance.`,
      }
    }
    return {
      notation: `Col ${op.col + 1} (rows ${op.startRow + 1}–${op.afterMatrix.length}) → 0 (tolerance)`,
      explanation: `No candidate entry in column ${op.col + 1} exceeds the scale-aware floating-point tolerance; clear residuals and advance to the next column.`,
    }
  }

  return {
    notation: 'Elimination halted (numerical overflow)',
    explanation:
      op.failureReason ||
      'Intermediate arithmetic produced a non-finite value; elimination stopped cleanly.',
  }
}

/**
 * Generates deterministic step-by-step REF or RREF derivation records directly
 * from `computeMatrixRank` / `performRowReduction` operations.
 */
export function generateRowReductionSteps(rankResult, mode = 'rref') {
  const targetMode = mode === 'ref' ? 'ref' : 'rref'
  const filteredOps =
    targetMode === 'ref'
      ? rankResult.operations.filter((op) => op.phase === 'ref')
      : rankResult.operations

  const steps = filteredOps.map((op, index) => {
    const details = buildOperationDetails(op)
    return {
      stepNumber: index + 1,
      phase: op.phase,
      operationType: op.operationType,
      notation: details.notation,
      sourceRow: op.sourceRow,
      targetRow: op.targetRow,
      factor: op.factor,
      beforeMatrix: op.beforeMatrix,
      afterMatrix: op.afterMatrix,
      pivotPosition: op.pivotPosition,
      highlightCells: buildHighlightsForOperation(op),
      explanation: details.explanation,
    }
  })

  const finalMatrix = targetMode === 'ref' ? rankResult.refMatrix : rankResult.rrefMatrix

  const finalHighlights = rankResult.pivotPositions.map((pos) => ({
    row: pos.row,
    col: pos.col,
    tone: 'positive',
  }))

  let summaryMessage = ''
  if (rankResult.numericalFailure) {
    summaryMessage =
      rankResult.failureReason ||
      'Row reduction encountered a non-finite intermediate value before completion.'
  } else if (steps.length === 0) {
    summaryMessage =
      targetMode === 'ref'
        ? 'Matrix A is already in Row Echelon Form (REF); no row operations are needed.'
        : 'Matrix A is already in Reduced Row Echelon Form (RREF); no row operations are needed.'
  } else {
    summaryMessage =
      targetMode === 'ref'
        ? `Reached Row Echelon Form (REF) in ${steps.length} operation${steps.length === 1 ? '' : 's'} with ${rankResult.rank} pivot${rankResult.rank === 1 ? '' : 's'}.`
        : `Reached Reduced Row Echelon Form (RREF) in ${steps.length} operation${steps.length === 1 ? '' : 's'} with ${rankResult.rank} unit pivot${rankResult.rank === 1 ? '' : 's'}.`
  }

  return {
    mode: targetMode,
    steps,
    finalMatrix,
    finalHighlights,
    summaryMessage,
    pivotPositions: rankResult.pivotPositions,
    numericalFailure: rankResult.numericalFailure,
  }
}

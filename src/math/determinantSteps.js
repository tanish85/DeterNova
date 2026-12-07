import {
  computeDeterminant,
  decomposeLU,
  getMinorSubmatrix,
} from './determinant.js'
import {
  formatMathNumber,
  formatMatrixForDisplay,
  formatSignedTerm,
} from './numberFormat.js'

const SUBSCRIPT_DIGITS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']

function toSubscript(num) {
  return String(num)
    .split('')
    .map((ch) => SUBSCRIPT_DIGITS[Number(ch)] ?? ch)
    .join('')
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value)
}

function formatSignPrefix(sign) {
  if (sign < 0) return '−'
  if (sign > 0) return '+'
  return ''
}

function formatDeterminantValueText(result) {
  if (!result || result.numericalFailure) {
    return 'Undetermined (Overflow)'
  }
  if (
    result.determinantRangeStatus === 'underflow' ||
    result.determinantRangeStatus === 'overflow'
  ) {
    const signStr = formatSignPrefix(result.determinantSign ?? 1)
    if (isFiniteNumber(result.log10Abs)) {
      return `≈ ${signStr}10^(${formatMathNumber(result.log10Abs, 6)}) (${result.determinantRangeStatus})`
    }
    return `Undetermined (${result.determinantRangeStatus})`
  }
  return formatMathNumber(result.value)
}

export function getAvailableDerivationMethods(n) {
  if (n === 1) {
    return [{ id: 'direct', label: 'Direct 1×1 Rule' }]
  }
  if (n === 2) {
    return [
      { id: 'direct', label: 'Direct 2×2 Formula' },
      { id: 'lu', label: 'Row Operations (LU)' },
    ]
  }
  if (n === 3) {
    return [
      { id: 'cofactor', label: 'Cofactor Expansion' },
      { id: 'lu', label: 'Row Operations (LU)' },
    ]
  }
  return [
    { id: 'lu', label: 'Row Operations (LU)' },
    { id: 'cofactor', label: 'Cofactor Expansion' },
  ]
}

export function getDefaultDerivationMethod(n) {
  if (n <= 2) return 'direct'
  if (n === 3) return 'cofactor'
  return 'lu'
}

function findSparsestLine(matrix) {
  const n = matrix.length
  let best = { kind: 'row', index: 0, zeroCount: -1 }

  for (let r = 0; r < n; r += 1) {
    let zeros = 0
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c] === 0) zeros += 1
    }
    if (zeros > best.zeroCount) {
      best = { kind: 'row', index: r, zeroCount: zeros }
    }
  }

  for (let c = 0; c < n; c += 1) {
    let zeros = 0
    for (let r = 0; r < n; r += 1) {
      if (matrix[r][c] === 0) zeros += 1
    }
    if (zeros > best.zeroCount) {
      best = { kind: 'col', index: c, zeroCount: zeros }
    }
  }

  return best
}

function buildStatusExplanation(result) {
  if (!result) {
    return 'Determinant evaluation is unavailable.'
  }

  if (
    result.numericalFailure === true ||
    result.singularityStatus === 'numerical-overflow'
  ) {
    const stageDetail = result.failedStep
      ? ` at row ${result.failedStep.targetRow + 1}, col ${result.failedStep.column + 1} (${result.failedStep.stage})`
      : ''
    return `Intermediate Gaussian elimination overflowed IEEE-754 finite range${stageDetail}; the determinant and mathematical invertibility are undetermined.`
  }

  if (result.singularityStatus === 'singular') {
    return 'Zero determinant or zero pivot was detected in IEEE-754 floating-point computation; finite-precision evaluation alone cannot formally prove exact algebraic singularity for inexact inputs.'
  }

  if (result.singularityStatus === 'near-singular') {
    const valText = formatDeterminantValueText(result)
    return `Evaluated determinant is ${valText}, which exhibits severe floating-point cancellation or ill-conditioning (near-singular); mathematical invertibility is undetermined in IEEE-754 precision.`
  }

  if (result.determinantRangeStatus === 'underflow') {
    const signLabel =
      (result.determinantSign ?? 1) < 0 ? 'negative (−)' : 'positive (+)'
    const magText = isFiniteNumber(result.log10Abs)
      ? `10^(${formatMathNumber(result.log10Abs, 6)})`
      : 'below IEEE-754 minimum normal range'
    return `All pivots are non-zero and well-conditioned (non-singular), but their product underflowed IEEE-754 scalar range to 0; determinant sign is ${signLabel} with magnitude ≈ ${magText}.`
  }

  if (result.determinantRangeStatus === 'overflow') {
    const signLabel =
      (result.determinantSign ?? 1) < 0 ? 'negative (−)' : 'positive (+)'
    const magText = isFiniteNumber(result.log10Abs)
      ? `10^(${formatMathNumber(result.log10Abs, 6)})`
      : 'above IEEE-754 maximum finite range'
    return `All pivots are non-zero and well-conditioned (non-singular), but their product overflowed IEEE-754 scalar range; determinant sign is ${signLabel} with magnitude ≈ ${magText}.`
  }

  return `Non-zero determinant ${formatMathNumber(result.value)} with healthy relative conditioning indicates a non-singular (invertible) matrix within finite-precision bounds.`
}

function buildDirectSteps(matrix, result) {
  if (result.n === 1) {
    const a = matrix[0][0]
    return {
      steps: [
        {
          id: 'direct-1x1',
          title: 'Apply 1×1 Determinant Definition',
          badge: 'Direct Rule',
          formula: `det([a₁₁]) = a₁₁ = ${formatMathNumber(a)}`,
          explanation:
            'For a 1×1 scalar matrix, the determinant equals its single entry directly (preserving sign).',
          matrixDisplay: formatMatrixForDisplay(matrix),
          matrixLabel: 'A =',
        },
      ],
      isComplete: true,
      numericalFailure: false,
      summaryValue: result.value,
    }
  }

  const [[a, b], [c, d]] = matrix
  const ad = a * d
  const bc = b * c
  const diff = ad - bc

  const adUnderflow = a !== 0 && d !== 0 && ad === 0
  const bcUnderflow = b !== 0 && c !== 0 && bc === 0
  const hasDirectIssue =
    !isFiniteNumber(ad) ||
    !isFiniteNumber(bc) ||
    !isFiniteNumber(diff) ||
    adUnderflow ||
    bcUnderflow ||
    result.numericalFailure === true

  if (hasDirectIssue) {
    const luResult = result.lu ?? decomposeLU(matrix)
    const fallbackNotice = {
      id: 'direct-2x2-fallback',
      title: 'Direct 2×2 Formula Exceeded Scalar Range',
      badge: 'LU Fallback',
      formula: 'det(A) via scaled LU row reduction',
      explanation:
        'Direct 2×2 intermediate products (a₁₁a₂₂ or a₁₂a₂₁) overflowed, underflowed, or produced an indeterminate difference in IEEE-754 arithmetic. Switching to scaled LU row reduction for reliable step-by-step evaluation.',
      matrixDisplay: formatMatrixForDisplay(matrix),
      matrixLabel: 'A =',
    }

    if (luResult && luResult.applicable) {
      const luDerivation = buildLUSteps(matrix, { ...result, lu: luResult })
      return {
        ...luDerivation,
        steps: [fallbackNotice, ...luDerivation.steps],
        usedFallback: 'lu',
        summaryValue: result.value,
      }
    }

    return {
      steps: [fallbackNotice],
      isComplete: false,
      numericalFailure: Boolean(result.numericalFailure),
      usedFallback: 'lu',
      summaryValue: result.value,
    }
  }

  return {
    steps: [
      {
        id: 'direct-2x2-formula',
        title: 'Apply 2×2 Determinant Formula',
        badge: 'Direct Formula',
        formula: 'det(A) = a₁₁a₂₂ − a₁₂a₂₁',
        explanation:
          'Multiply the main-diagonal entries and subtract the product of the anti-diagonal entries (evaluated in IEEE-754 floating-point arithmetic).',
        matrixDisplay: formatMatrixForDisplay(matrix),
        matrixLabel: 'A =',
      },
      {
        id: 'direct-2x2-products',
        title: 'Evaluate Diagonal Products',
        badge: 'Substitution',
        formula: `(${formatSignedTerm(a)} · ${formatSignedTerm(d)}) − (${formatSignedTerm(b)} · ${formatSignedTerm(c)}) = ${formatMathNumber(ad)} − ${formatSignedTerm(bc)}`,
        explanation: `Main diagonal product is ${formatMathNumber(ad)} and anti-diagonal product is ${formatMathNumber(bc)}.`,
      },
      {
        id: 'direct-2x2-final',
        title: 'Compute Final Difference',
        badge: result.isNearSingular ? 'Near-Singular' : 'Result',
        formula: `det(A) = ${formatDeterminantValueText(result)}`,
        explanation: buildStatusExplanation(result),
      },
    ],
    isComplete: true,
    numericalFailure: false,
    summaryValue: result.value,
  }
}

function evaluateMinorFailureReason(minorResult) {
  if (!minorResult || !minorResult.applicable) {
    return minorResult?.reason || 'Minor determinant evaluation failed.'
  }
  if (
    minorResult.numericalFailure === true ||
    minorResult.singularityStatus === 'numerical-overflow'
  ) {
    return 'Intermediate elimination overflowed IEEE-754 range inside this minor.'
  }
  if (
    minorResult.determinantRangeStatus === 'underflow' ||
    minorResult.determinantRangeStatus === 'overflow'
  ) {
    return `Minor determinant scalar ${minorResult.determinantRangeStatus}ed IEEE-754 Number range.`
  }
  if (!isFiniteNumber(minorResult.value)) {
    return 'Minor determinant produced a non-finite value.'
  }
  return null
}

function buildCofactorSteps(matrix, result, minorEvaluator = computeDeterminant) {
  const n = matrix.length
  const line = findSparsestLine(matrix)
  const lineLabel =
    line.kind === 'row' ? `Row ${line.index + 1}` : `Column ${line.index + 1}`

  const terms = []
  let cofactorSum = 0
  let cofactorFailed = false
  let failureReason = null

  for (let k = 0; k < n; k += 1) {
    const r = line.kind === 'row' ? line.index : k
    const c = line.kind === 'row' ? k : line.index
    const entry = matrix[r][c]
    const sign = (r + c) % 2 === 0 ? 1 : -1

    if (entry === 0) {
      terms.push({
        row: r,
        col: c,
        entry,
        sign,
        skipped: true,
        failed: false,
        minorMatrix: null,
        minorDet: null,
        contribution: 0,
      })
      continue
    }

    const minorMatrix = getMinorSubmatrix(matrix, r, c)
    const minorResult = minorEvaluator(minorMatrix)
    const minorError = evaluateMinorFailureReason(minorResult)

    if (minorError) {
      cofactorFailed = true
      failureReason = minorError
      terms.push({
        row: r,
        col: c,
        entry,
        sign,
        skipped: false,
        failed: true,
        failureReason: minorError,
        minorMatrix,
        minorDet: null,
        contribution: null,
      })
      break
    }

    const minorDet = minorResult.value
    const contribution = sign * entry * minorDet
    const contributionUnderflowed = minorDet !== 0 && contribution === 0

    if (!isFiniteNumber(contribution) || contributionUnderflowed) {
      const reason = contributionUnderflowed
        ? 'Weighted cofactor contribution underflowed IEEE-754 range to 0.'
        : 'Weighted cofactor contribution overflowed IEEE-754 finite range.'
      cofactorFailed = true
      failureReason = reason
      terms.push({
        row: r,
        col: c,
        entry,
        sign,
        skipped: false,
        failed: true,
        failureReason: reason,
        minorMatrix,
        minorDet,
        contribution: null,
      })
      break
    }

    const nextSum = cofactorSum + contribution
    if (!isFiniteNumber(nextSum)) {
      const reason = 'Accumulated cofactor sum overflowed IEEE-754 finite range.'
      cofactorFailed = true
      failureReason = reason
      terms.push({
        row: r,
        col: c,
        entry,
        sign,
        skipped: false,
        failed: true,
        failureReason: reason,
        minorMatrix,
        minorDet,
        contribution,
      })
      break
    }

    cofactorSum = nextSum
    terms.push({
      row: r,
      col: c,
      entry,
      sign,
      skipped: false,
      failed: false,
      minorMatrix,
      minorDet,
      contribution,
    })
  }

  const symbolicParts = []
  for (let k = 0; k < n; k += 1) {
    const r = line.kind === 'row' ? line.index : k
    const c = line.kind === 'row' ? k : line.index
    const signSym = (r + c) % 2 === 0 ? '+' : '−'
    const idxSub = `${toSubscript(r + 1)},${toSubscript(c + 1)}`
    symbolicParts.push(`${signSym} a${idxSub}·det(M${idxSub})`)
  }

  const highlightCells = Array.from({ length: n }, (_, k) => ({
    row: line.kind === 'row' ? line.index : k,
    col: line.kind === 'row' ? k : line.index,
  }))

  const steps = [
    {
      id: 'cofactor-select-line',
      title: `Expand Along ${lineLabel}`,
      badge: 'Line Selection',
      formula: `det(A) = ${symbolicParts.join(' ').replace(/^\+\s*/, '')}`,
      explanation:
        line.zeroCount > 0
          ? `${lineLabel} contains ${line.zeroCount} zero ${line.zeroCount === 1 ? 'entry' : 'entries'}, minimizing minor evaluations.`
          : `All rows and columns are non-zero; expanding along ${lineLabel}.`,
      matrixDisplay: formatMatrixForDisplay(matrix),
      matrixLabel: 'A =',
      highlightCells,
    },
  ]

  terms.forEach((t) => {
    const coord = `(${t.row + 1},${t.col + 1})`
    const signLabel = t.sign > 0 ? '+1' : '−1'

    if (t.skipped) {
      steps.push({
        id: `cofactor-term-${t.row}-${t.col}`,
        title: `Term a${coord} = 0 (Skipped)`,
        badge: 'Zero Entry',
        formula: `(${signLabel}) · 0 · det(M${coord}) = 0`,
        explanation: `Because entry a${coord} equals 0, its minor cofactor contributes 0 to the sum.`,
      })
      return
    }

    if (t.failed) {
      steps.push({
        id: `cofactor-term-${t.row}-${t.col}`,
        title: `Minor M${coord} Evaluation Failed`,
        badge: 'Numerical Failure',
        formula: `(${signLabel}) · ${formatSignedTerm(t.entry)} · det(M${coord}) → Incomplete`,
        explanation: t.failureReason,
        matrixDisplay: formatMatrixForDisplay(t.minorMatrix),
        matrixLabel: `M${coord} =`,
      })
      return
    }

    steps.push({
      id: `cofactor-term-${t.row}-${t.col}`,
      title: `Evaluate Minor M${coord}`,
      badge: `Sign ${signLabel}`,
      formula: `(${signLabel}) · ${formatSignedTerm(t.entry)} · (${formatMathNumber(t.minorDet)}) = ${formatMathNumber(t.contribution)}`,
      explanation: `Removing Row ${t.row + 1} and Column ${t.col + 1} leaves a ${n - 1}×${n - 1} minor with det(M${coord}) = ${formatMathNumber(t.minorDet)}.`,
      matrixDisplay: formatMatrixForDisplay(t.minorMatrix),
      matrixLabel: `M${coord} =`,
    })
  })

  if (cofactorFailed) {
    const canonicalNote =
      result.numericalFailure
        ? 'The main determinant engine also encountered numerical failure.'
        : `Authoritative engine result remains ${formatDeterminantValueText(result)}.`

    steps.push({
      id: 'cofactor-incomplete',
      title: 'Cofactor Derivation Incomplete',
      badge: 'Incomplete',
      formula: result.numericalFailure
        ? 'det(A) = Undetermined'
        : `Canonical det(A) = ${formatDeterminantValueText(result)}`,
      explanation: `Cofactor expansion could not complete safely: ${failureReason} ${canonicalNote}`,
    })

    return {
      steps,
      terms,
      cofactorSum: null,
      hasDiscrepancy: false,
      discrepancy: null,
      isComplete: false,
      numericalFailure: true,
      failureReason,
      summaryValue: result.value,
    }
  }

  const sumExpression = terms
    .map((t, idx) => {
      const valStr = formatMathNumber(t.contribution)
      if (idx === 0) return valStr
      return t.contribution < 0
        ? `− ${formatMathNumber(Math.abs(t.contribution))}`
        : `+ ${valStr}`
    })
    .join(' ')

  const canonicalAvailable = isFiniteNumber(result.value)
  const discrepancy = canonicalAvailable
    ? Math.abs(cofactorSum - result.value)
    : null
  const scaleRef = canonicalAvailable
    ? Math.max(1, Math.abs(result.value), Math.abs(cofactorSum))
    : 1
  const hasDiscrepancy =
    discrepancy !== null && discrepancy > scaleRef * 1e-13

  let consistencyNote = ''
  if (result.numericalFailure) {
    consistencyNote =
      ' Note: the main determinant engine reported numerical overflow during LU elimination, so the canonical result remains undetermined.'
  } else if (
    result.determinantRangeStatus === 'underflow' ||
    result.determinantRangeStatus === 'overflow'
  ) {
    consistencyNote = ` Authoritative scaled engine result: ${formatDeterminantValueText(result)}.`
  } else if (hasDiscrepancy) {
    consistencyNote = ` Note: cofactor sum (${formatMathNumber(cofactorSum)}) differs slightly from the canonical engine result (${formatMathNumber(result.value)}) by ${formatMathNumber(discrepancy)} due to IEEE-754 floating-point rounding order; the canonical result remains authoritative.`
  }

  steps.push({
    id: 'cofactor-sum',
    title: 'Sum Cofactor Contributions',
    badge: result.isNearSingular ? 'Near-Singular' : 'Result',
    formula: `Σ = ${sumExpression} = ${formatMathNumber(cofactorSum)}`,
    explanation: `${buildStatusExplanation(result)}${consistencyNote}`,
  })

  return {
    steps,
    terms,
    cofactorSum,
    hasDiscrepancy,
    discrepancy,
    isComplete: !result.numericalFailure,
    numericalFailure: Boolean(result.numericalFailure),
    summaryValue: result.value,
  }
}

function buildLUSteps(matrix, result) {
  const lu = result.lu ?? decomposeLU(matrix)
  if (!lu || !lu.applicable) {
    return {
      steps: [],
      isComplete: false,
      numericalFailure: false,
      summaryValue: null,
    }
  }

  const steps = [
    {
      id: 'lu-init',
      title: 'Initialize Row Reduction (LU)',
      badge: 'Sign: +1',
      formula: 'det(A) = (+1) · det(U₀)',
      explanation:
        'Reduce A to upper-triangular form U using row swaps (× −1) and row replacements (× 1). Raw floating-point intermediate values are preserved without premature rounding.',
      matrixDisplay: formatMatrixForDisplay(matrix),
      matrixLabel: 'A =',
    },
  ]

  lu.steps.forEach((step, idx) => {
    if (step.type === 'swap') {
      steps.push({
        id: `lu-step-${idx}`,
        title: `Row Swap: R${toSubscript(step.rowA + 1)} ↔ R${toSubscript(step.rowB + 1)}`,
        badge: `Swap · Sign: ${step.sign > 0 ? '+1' : '−1'}`,
        formula: `R${toSubscript(step.rowA + 1)} ↔ R${toSubscript(step.rowB + 1)}   ⇒   running sign = ${step.sign > 0 ? '+1' : '−1'}`,
        explanation:
          'Swapping two rows reverses the sign of the determinant. Scaled partial pivoting selects the strongest pivot relative to row scale.',
        matrixDisplay: formatMatrixForDisplay(step.matrix),
        matrixLabel: `U${toSubscript(idx + 1)} =`,
      })
      return
    }

    if (step.type === 'replace') {
      const opsText = step.eliminations
        .map((op) => {
          const absFactor = formatMathNumber(Math.abs(op.factor))
          const operator = op.factor >= 0 ? '−' : '+'
          return `R${toSubscript(op.targetRow + 1)} ← R${toSubscript(op.targetRow + 1)} ${operator} ${absFactor}·R${toSubscript(op.pivotRow + 1)}`
        })
        .join('; ')

      steps.push({
        id: `lu-step-${idx}`,
        title: `Eliminate Column ${step.pivotIndex + 1}`,
        badge: `Replace · Sign: ${step.sign > 0 ? '+1' : '−1'}`,
        formula: opsText,
        explanation:
          'Adding a scalar multiple of one row to another leaves the determinant unchanged.',
        matrixDisplay: formatMatrixForDisplay(step.matrix),
        matrixLabel: `U${toSubscript(idx + 1)} =`,
      })
      return
    }

    if (step.type === 'zero-pivot') {
      steps.push({
        id: `lu-step-${idx}`,
        title: `Zero Pivot at Column ${step.pivotIndex + 1}`,
        badge: 'Zero Detected',
        formula: `Pivot u₍${step.pivotIndex + 1},${step.pivotIndex + 1}₎ = 0   ⇒   det(A) = 0`,
        explanation:
          'Every remaining entry in this column is zero in IEEE-754 arithmetic, so the upper-triangular factor has a zero diagonal entry and det(A) evaluates to 0.',
        matrixDisplay: formatMatrixForDisplay(step.matrix),
        matrixLabel: 'U =',
      })
      return
    }

    if (step.type === 'numerical-overflow') {
      const targetRow = (step.targetRow ?? 0) + 1
      const pivotRow = (step.pivotIndex ?? 0) + 1
      const col = (step.column ?? 0) + 1
      steps.push({
        id: `lu-step-${idx}`,
        title: `Numerical Overflow at R${toSubscript(targetRow)} (Col ${col})`,
        badge: 'Numerical Failure',
        formula: `R${toSubscript(targetRow)} ← R${toSubscript(targetRow)} − factor·R${toSubscript(pivotRow)}  [stage: ${step.stage}]`,
        explanation: `Gaussian elimination halted before continuing with non-finite values: intermediate ${step.stage} overflowed IEEE-754 finite range. ${buildStatusExplanation(lu)}`,
        matrixDisplay: formatMatrixForDisplay(step.matrix),
        matrixLabel: 'U =',
      })
    }
  })

  if (lu.numericalFailure) {
    return {
      steps,
      lu,
      isComplete: false,
      numericalFailure: true,
      summaryValue: null,
    }
  }

  const hasValidPivots =
    Array.isArray(lu.pivots) &&
    lu.pivots.length === matrix.length &&
    lu.pivots.every((p) => isFiniteNumber(p))

  if (!lu.isSingular && hasValidPivots) {
    const diagTerms = lu.pivots.map((p) => formatSignedTerm(p)).join(' · ')
    const signStr = lu.sign > 0 ? '+1' : '−1'
    const resultText = formatDeterminantValueText(lu)

    steps.push({
      id: 'lu-final-product',
      title: 'Multiply Upper-Triangular Diagonal',
      badge: lu.isNearSingular
        ? 'Near-Singular'
        : lu.determinantRangeStatus !== 'in-range'
          ? lu.determinantRangeStatus === 'underflow'
            ? 'Range Underflow'
            : 'Range Overflow'
          : 'Result',
      formula: `det(A) = (${signStr}) · (${diagTerms}) ${lu.determinantRangeStatus === 'in-range' ? `= ${resultText}` : resultText}`,
      explanation: `In upper-triangular form, det(U) equals the product of its diagonal pivots, scaled by (−1)^${lu.swapCount} from ${lu.swapCount} row ${lu.swapCount === 1 ? 'swap' : 'swaps'}. ${buildStatusExplanation(lu)}`,
      matrixDisplay: formatMatrixForDisplay(lu.upperMatrix),
      matrixLabel: 'U =',
      highlightCells: lu.pivots.map((_, i) => ({ row: i, col: i })),
    })
  }

  return {
    steps,
    lu,
    isComplete: true,
    numericalFailure: false,
    summaryValue: result.value,
  }
}

/**
 * Generates authentic step-by-step derivations from a validated square matrix
 * and its determinant result (consuming result.lu directly without duplicating LU).
 */
export function generateDeterminantSteps(
  matrix,
  result,
  requestedMethod = null,
  options = {}
) {
  if (!result || !result.applicable) {
    return {
      method: null,
      steps: [],
      isComplete: false,
      numericalFailure: false,
      summaryValue: null,
    }
  }

  const n = result.n
  const available = getAvailableDerivationMethods(n).map((m) => m.id)
  const method = available.includes(requestedMethod)
    ? requestedMethod
    : getDefaultDerivationMethod(n)

  if (method === 'direct') {
    return {
      method,
      ...buildDirectSteps(matrix, result),
    }
  }

  if (method === 'cofactor') {
    return {
      method,
      ...buildCofactorSteps(matrix, result, options.minorEvaluator),
    }
  }

  return {
    method: 'lu',
    ...buildLUSteps(matrix, result),
  }
}

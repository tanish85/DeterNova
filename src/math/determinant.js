/**
 * Pure numerical determinant engine using IEEE-754 finite-precision arithmetic.
 * Zero React, DOM, or display-formatting dependencies.
 *
 * Numerical honesty model:
 * - Never classifies a nonzero determinant as singular merely because |det| is small.
 * - Never prematurely zeroes legitimate small intermediate elimination entries.
 * - Separates determinant scalar range ('in-range' | 'underflow' | 'overflow') from
 *   singularity classification so underflow/overflow is not mislabeled as singularity.
 * - Separates numerical reliability from mathematical invertibility:
 *   - 'singular'           : zero pivot or zero value detected in floating-point arithmetic
 *                            (finite-precision evaluation cannot prove exact algebraic singularity)
 *   - 'near-singular'      : nonzero result with severe cancellation / ill-conditioning
 *                            (mathematicalInvertibility: 'undetermined', isInvertible: null)
 *   - 'non-singular'       : nonzero result (or non-zero pivots with range overflow/underflow)
 *                            with healthy relative conditioning
 *   - 'numerical-overflow' : intermediate Gaussian elimination overflowed IEEE-754 range
 *                            (distinct from singularity and near-singularity)
 */

const NEAR_SINGULAR_RELATIVE_THRESHOLD = 1e-11
const POW2_512 = 2 ** 512
const POW2_NEG_512 = 2 ** -512

/**
 * Computes sign, base-10 log magnitude, and overflow/underflow-safe scalar
 * product of non-zero pivots using exact power-of-2 mantissa/exponent scaling.
 * Prevents intermediate overflow/underflow when the final determinant is representable.
 */
function multiplyPivotsScaled(pivots, initialSign) {
  let mantissa = initialSign
  let exp2 = 0
  let log10Abs = 0
  let determinantSign = initialSign

  for (let i = 0; i < pivots.length; i += 1) {
    let p = pivots[i]
    determinantSign *= Math.sign(p)
    log10Abs += Math.log10(Math.abs(p))

    // Scale pivot into roughly [2^-512, 2^512] before normalizing mantissa to [1, 2)
    while (Math.abs(p) >= POW2_512) {
      p *= POW2_NEG_512
      exp2 += 512
    }
    while (Math.abs(p) < POW2_NEG_512) {
      p *= POW2_512
      exp2 -= 512
    }

    const pExp = Math.floor(Math.log2(Math.abs(p)))
    const pMantissa = p * (2 ** -pExp)

    mantissa *= pMantissa
    exp2 += pExp

    // Keep accumulated mantissa magnitude in [1, 2)
    const mAbs = Math.abs(mantissa)
    if (mAbs >= 2 || mAbs < 1) {
      const mExp = Math.floor(Math.log2(mAbs))
      mantissa *= 2 ** -mExp
      exp2 += mExp
    }
  }

  // Reconstruct IEEE-754 scalar safely from (mantissa, exp2)
  let value = mantissa
  let remExp = exp2
  while (remExp >= 512 && Number.isFinite(value)) {
    value *= POW2_512
    remExp -= 512
  }
  while (remExp <= -512 && value !== 0) {
    value *= POW2_NEG_512
    remExp += 512
  }
  if (Number.isFinite(value) && value !== 0 && remExp !== 0) {
    value *= 2 ** remExp
  }

  value = normalizeZero(value)

  let determinantRangeStatus = 'in-range'
  if (!Number.isFinite(value)) {
    determinantRangeStatus = 'overflow'
  } else if (value === 0) {
    determinantRangeStatus = 'underflow'
  }

  return {
    value,
    determinantSign,
    log10Abs,
    determinantRangeStatus,
  }
}

function buildStatusMetadata({
  singularityStatus,
  determinantRangeStatus = 'in-range',
  determinantSign = 0,
  log10Abs = -Infinity,
  numericalFailure = false,
  failureReason = null,
}) {
  const isSingular = singularityStatus === 'singular'
  const isNearSingular = singularityStatus === 'near-singular'
  const isNumericalFailure =
    numericalFailure || singularityStatus === 'numerical-overflow'
  const isNumericallyUncertain = isNearSingular || isNumericalFailure

  let mathematicalInvertibility = 'invertible'
  let isInvertible = true
  let singularityNote =
    'Non-zero determinant with healthy relative conditioning in finite-precision evaluation.'

  if (isNumericalFailure) {
    mathematicalInvertibility = 'undetermined'
    isInvertible = null
    singularityNote =
      'Intermediate Gaussian elimination exceeded IEEE-754 finite numeric range; determinant and invertibility could not be determined without overflow.'
  } else if (isSingular) {
    mathematicalInvertibility = 'zero-detected-floating-point'
    isInvertible = false
    singularityNote =
      'Zero determinant or zero pivot detected in IEEE-754 floating-point computation; finite precision alone does not constitute a formal algebraic proof of singularity.'
  } else if (isNearSingular) {
    mathematicalInvertibility = 'undetermined'
    isInvertible = null
    singularityNote =
      'Severe floating-point cancellation or ill-conditioning detected; mathematical invertibility is undetermined in IEEE-754 precision.'
  } else if (determinantRangeStatus === 'underflow') {
    singularityNote =
      'All pivots are non-zero and well-conditioned, but their product underflowed IEEE-754 Number range to 0; refer to determinantSign and log10Abs.'
  } else if (determinantRangeStatus === 'overflow') {
    singularityNote =
      'All pivots are non-zero and well-conditioned, but their product overflowed IEEE-754 Number range; refer to determinantSign and log10Abs.'
  }

  return {
    singularityStatus,
    isSingular: isNumericalFailure ? null : isSingular,
    isNearSingular,
    isInvertible,
    mathematicalInvertibility,
    numericalFailure: isNumericalFailure,
    failureReason,
    isNumericallyUncertain,
    isNumericallyReliable:
      !isNumericallyUncertain && determinantRangeStatus === 'in-range',
    determinantRangeStatus,
    determinantSign,
    log10Abs,
    singularityNote,
  }
}

function cloneMatrix(matrix) {
  return matrix.map((row) => row.slice())
}

function normalizeZero(value) {
  return Object.is(value, -0) || value === 0 ? 0 : value
}

function validateSquareMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { valid: false, reason: 'Matrix is empty or unavailable.' }
  }

  const rows = matrix.length
  const cols = Array.isArray(matrix[0]) ? matrix[0].length : 0
  if (cols === 0) {
    return { valid: false, reason: 'Matrix has zero columns.' }
  }

  for (let r = 0; r < rows; r += 1) {
    if (!Array.isArray(matrix[r]) || matrix[r].length !== cols) {
      return { valid: false, reason: 'Matrix rows have inconsistent lengths.' }
    }
    for (let c = 0; c < cols; c += 1) {
      if (typeof matrix[r][c] !== 'number' || !Number.isFinite(matrix[r][c])) {
        return {
          valid: false,
          reason: `Non-finite or missing value at row ${r + 1}, col ${c + 1}.`,
        }
      }
    }
  }

  if (rows !== cols) {
    return {
      valid: false,
      isSquare: false,
      rows,
      cols,
      reason: `Determinant is defined only for square n×n matrices (received ${rows}×${cols}).`,
    }
  }

  return { valid: true, isSquare: true, n: rows }
}

/**
 * Single shared LU decomposition (Gaussian elimination with partial pivoting).
 * Consumed by both numerical determinant evaluation and LU derivation generation.
 *
 * Preserves raw floating-point intermediate values without aggressive epsilon
 * snapping; tracks row-scaled relative pivot magnitudes separately to detect
 * ill-conditioning / near-singularity honestly.
 */
export function decomposeLU(matrix) {
  const check = validateSquareMatrix(matrix)
  if (!check.valid) {
    return {
      applicable: false,
      reason: check.reason,
    }
  }

  const n = check.n
  const work = cloneMatrix(matrix)

  // Track each row's initial infinity norm so conditioning is evaluated
  // relative to that row's own scale (robust across huge row magnitude ratios).
  const rowScales = work.map((row) => {
    let maxAbs = 0
    for (let c = 0; c < n; c += 1) {
      const a = Math.abs(row[c])
      if (a > maxAbs) maxAbs = a
    }
    return maxAbs
  })

  const steps = []
  let swapCount = 0
  let sign = 1
  let minRelativePivot = Infinity

  for (let k = 0; k < n; k += 1) {
    // Row-scaled partial pivoting: maximize |work[r][k]| / rowScales[r]
    // so large differences in row/column magnitudes do not distort pivot choice.
    let pivotRow = k
    let bestScaledRatio = -1
    let bestPivotAbs = 0

    for (let r = k; r < n; r += 1) {
      const candidateAbs = Math.abs(work[r][k])
      if (candidateAbs === 0) continue

      const scale = rowScales[r]
      const ratio = scale > 0 ? candidateAbs / scale : 0

      if (
        ratio > bestScaledRatio ||
        (ratio === bestScaledRatio && candidateAbs > bestPivotAbs)
      ) {
        bestScaledRatio = ratio
        bestPivotAbs = candidateAbs
        pivotRow = r
      }
    }

    // Exact zero column below diagonal -> exact singular matrix in current precision
    if (bestPivotAbs === 0) {
      steps.push({
        type: 'zero-pivot',
        pivotIndex: k,
        matrix: cloneMatrix(work),
        sign,
        swapCount,
        multiplierEffect: 0,
      })

      return {
        applicable: true,
        n,
        value: 0,
        sign,
        swapCount,
        ...buildStatusMetadata({
          singularityStatus: 'singular',
          determinantRangeStatus: 'in-range',
          determinantSign: 0,
          log10Abs: -Infinity,
        }),
        minRelativePivot: 0,
        upperMatrix: cloneMatrix(work),
        pivots: work.map((row, idx) => (idx < k ? normalizeZero(row[idx]) : 0)),
        steps,
        rowScales,
      }
    }

    if (pivotRow !== k) {
      const tempRow = work[k]
      work[k] = work[pivotRow]
      work[pivotRow] = tempRow

      const tempScale = rowScales[k]
      rowScales[k] = rowScales[pivotRow]
      rowScales[pivotRow] = tempScale

      swapCount += 1
      sign *= -1

      steps.push({
        type: 'swap',
        rowA: k,
        rowB: pivotRow,
        matrix: cloneMatrix(work),
        sign,
        swapCount,
        multiplierEffect: -1,
      })
    }

    const activePivot = work[k][k]
    const activeRowScale = rowScales[k]
    const relativePivot =
      activeRowScale > 0 ? Math.abs(activePivot) / activeRowScale : 0
    if (relativePivot < minRelativePivot) {
      minRelativePivot = relativePivot
    }

    const eliminations = []

    for (let r = k + 1; r < n; r += 1) {
      const target = work[r][k]
      if (target === 0) continue

      const factor = target / activePivot
      if (!Number.isFinite(factor)) {
        const failedStep = {
          pivotIndex: k,
          targetRow: r,
          column: k,
          stage: 'factor',
        }
        steps.push({
          type: 'numerical-overflow',
          ...failedStep,
          matrix: cloneMatrix(work),
          sign,
          swapCount,
        })
        return {
          applicable: true,
          n,
          value: null,
          sign,
          swapCount,
          ...buildStatusMetadata({
            singularityStatus: 'numerical-overflow',
            determinantRangeStatus: 'intermediate-overflow',
            determinantSign: null,
            log10Abs: null,
            numericalFailure: true,
            failureReason: 'intermediate-elimination-overflow',
          }),
          failedStep,
          minRelativePivot: minRelativePivot === Infinity ? 1 : minRelativePivot,
          upperMatrix: cloneMatrix(work),
          pivots: work.map((row, idx) => (idx <= k ? normalizeZero(row[idx]) : null)),
          steps,
          rowScales,
        }
      }

      // Column entry below pivot is eliminated by definition of Gaussian elimination
      work[r][k] = 0
      for (let c = k + 1; c < n; c += 1) {
        const scaledPivotEntry = factor * work[k][c]
        if (!Number.isFinite(scaledPivotEntry)) {
          const failedStep = {
            pivotIndex: k,
            targetRow: r,
            column: c,
            stage: 'product',
          }
          steps.push({
            type: 'numerical-overflow',
            ...failedStep,
            matrix: cloneMatrix(work),
            sign,
            swapCount,
          })
          return {
            applicable: true,
            n,
            value: null,
            sign,
            swapCount,
            ...buildStatusMetadata({
              singularityStatus: 'numerical-overflow',
              determinantRangeStatus: 'intermediate-overflow',
              determinantSign: null,
              log10Abs: null,
              numericalFailure: true,
              failureReason: 'intermediate-elimination-overflow',
            }),
            failedStep,
            minRelativePivot: minRelativePivot === Infinity ? 1 : minRelativePivot,
            upperMatrix: cloneMatrix(work),
            pivots: work.map((row, idx) => (idx <= k ? normalizeZero(row[idx]) : null)),
            steps,
            rowScales,
          }
        }

        // Preserve raw floating-point subtraction without premature epsilon snapping
        const updated = work[r][c] - scaledPivotEntry
        if (!Number.isFinite(updated)) {
          const failedStep = {
            pivotIndex: k,
            targetRow: r,
            column: c,
            stage: 'subtract',
          }
          steps.push({
            type: 'numerical-overflow',
            ...failedStep,
            matrix: cloneMatrix(work),
            sign,
            swapCount,
          })
          return {
            applicable: true,
            n,
            value: null,
            sign,
            swapCount,
            ...buildStatusMetadata({
              singularityStatus: 'numerical-overflow',
              determinantRangeStatus: 'intermediate-overflow',
              determinantSign: null,
              log10Abs: null,
              numericalFailure: true,
              failureReason: 'intermediate-elimination-overflow',
            }),
            failedStep,
            minRelativePivot: minRelativePivot === Infinity ? 1 : minRelativePivot,
            upperMatrix: cloneMatrix(work),
            pivots: work.map((row, idx) => (idx <= k ? normalizeZero(row[idx]) : null)),
            steps,
            rowScales,
          }
        }

        work[r][c] = updated
      }

      eliminations.push({
        targetRow: r,
        pivotRow: k,
        factor,
      })
    }

    if (eliminations.length > 0) {
      steps.push({
        type: 'replace',
        pivotIndex: k,
        eliminations,
        matrix: cloneMatrix(work),
        sign,
        swapCount,
        multiplierEffect: 1,
      })
    }
  }

  const pivots = Array.from({ length: n }, (_, i) => normalizeZero(work[i][i]))
  const scaled = multiplyPivotsScaled(pivots, sign)

  const normalizedMinRel = minRelativePivot === Infinity ? 1 : minRelativePivot
  const isConditioningUncertain =
    normalizedMinRel <= NEAR_SINGULAR_RELATIVE_THRESHOLD

  const singularityStatus = isConditioningUncertain
    ? 'near-singular'
    : 'non-singular'

  return {
    applicable: true,
    n,
    value: scaled.value,
    sign,
    swapCount,
    ...buildStatusMetadata({
      singularityStatus,
      determinantRangeStatus: scaled.determinantRangeStatus,
      determinantSign: scaled.determinantSign,
      log10Abs: scaled.log10Abs,
    }),
    minRelativePivot: normalizedMinRel,
    upperMatrix: cloneMatrix(work),
    pivots,
    steps,
    rowScales,
  }
}

function classifyDirectResult(rawValue, termScale, hasTermRangeIssue, lu) {
  if (lu.numericalFailure) {
    return {
      value: null,
      cancellationRatio: lu.minRelativePivot,
      failedStep: lu.failedStep ?? null,
      statusMeta: buildStatusMetadata({
        singularityStatus: lu.singularityStatus,
        determinantRangeStatus: lu.determinantRangeStatus,
        determinantSign: lu.determinantSign,
        log10Abs: lu.log10Abs,
        numericalFailure: lu.numericalFailure,
        failureReason: lu.failureReason,
      }),
    }
  }

  // If direct product terms or termScale overflowed, underflowed to 0, or cancelled to NaN
  // (e.g., Infinity - Infinity), defer range & conditioning metadata to shared LU.
  if (
    hasTermRangeIssue ||
    !Number.isFinite(rawValue) ||
    !Number.isFinite(termScale)
  ) {
    return {
      value: lu.value,
      cancellationRatio: lu.minRelativePivot,
      failedStep: null,
      statusMeta: buildStatusMetadata({
        singularityStatus: lu.singularityStatus,
        determinantRangeStatus: lu.determinantRangeStatus,
        determinantSign: lu.determinantSign,
        log10Abs: lu.log10Abs,
      }),
    }
  }

  const value = normalizeZero(rawValue)
  if (value === 0) {
    return {
      value: 0,
      cancellationRatio: 0,
      failedStep: null,
      statusMeta: buildStatusMetadata({
        singularityStatus: 'singular',
        determinantRangeStatus: 'in-range',
        determinantSign: 0,
        log10Abs: -Infinity,
      }),
    }
  }

  const cancellationRatio =
    termScale > 0 ? Math.abs(value) / termScale : 1
  const singularityStatus =
    cancellationRatio <= NEAR_SINGULAR_RELATIVE_THRESHOLD
      ? 'near-singular'
      : 'non-singular'

  return {
    value,
    cancellationRatio,
    failedStep: null,
    statusMeta: buildStatusMetadata({
      singularityStatus,
      determinantRangeStatus: 'in-range',
      determinantSign: Math.sign(value),
      log10Abs: Math.log10(Math.abs(value)),
    }),
  }
}

function compute1x1(matrix) {
  const value = normalizeZero(matrix[0][0])
  const singularityStatus = value === 0 ? 'singular' : 'non-singular'
  return {
    applicable: true,
    n: 1,
    value,
    ...buildStatusMetadata({
      singularityStatus,
      determinantRangeStatus: 'in-range',
      determinantSign: value === 0 ? 0 : Math.sign(value),
      log10Abs: value === 0 ? -Infinity : Math.log10(Math.abs(value)),
    }),
    cancellationRatio: value === 0 ? 0 : 1,
    method: 'direct-1x1',
    lu: null,
  }
}

function productRangeFailed(factors, product) {
  if (!Number.isFinite(product)) return true
  return product === 0 && factors.every((f) => f !== 0)
}

function compute2x2(matrix) {
  const [[a, b], [c, d]] = matrix
  const ad = a * d
  const bc = b * c
  const raw = ad - bc
  const termScale = Math.abs(ad) + Math.abs(bc)
  const hasTermRangeIssue =
    productRangeFailed([a, d], ad) || productRangeFailed([b, c], bc)

  const lu = decomposeLU(matrix)
  const classified = classifyDirectResult(raw, termScale, hasTermRangeIssue, lu)

  return {
    applicable: true,
    n: 2,
    value: classified.value,
    ...classified.statusMeta,
    failedStep: classified.failedStep,
    cancellationRatio: classified.cancellationRatio,
    method: 'direct-2x2',
    lu,
  }
}

function compute3x3(matrix) {
  const [
    [a, b, c],
    [d, e, f],
    [g, h, i],
  ] = matrix

  const ei = e * i
  const fh = f * h
  const di = d * i
  const fg = f * g
  const dh = d * h
  const eg = e * g

  const minor0 = ei - fh
  const minor1 = di - fg
  const minor2 = dh - eg

  const term0 = a * minor0
  const term1 = b * minor1
  const term2 = c * minor2
  const raw = term0 - term1 + term2

  const hasTermRangeIssue =
    productRangeFailed([e, i], ei) ||
    productRangeFailed([f, h], fh) ||
    productRangeFailed([d, i], di) ||
    productRangeFailed([f, g], fg) ||
    productRangeFailed([d, h], dh) ||
    productRangeFailed([e, g], eg) ||
    productRangeFailed([a, minor0], term0) ||
    productRangeFailed([b, minor1], term1) ||
    productRangeFailed([c, minor2], term2)

  const productScale =
    Math.abs(a * e * i) +
    Math.abs(a * f * h) +
    Math.abs(b * d * i) +
    Math.abs(b * f * g) +
    Math.abs(c * d * h) +
    Math.abs(c * e * g)

  const lu = decomposeLU(matrix)
  const classified = classifyDirectResult(
    raw,
    productScale,
    hasTermRangeIssue || !Number.isFinite(productScale),
    lu
  )

  return {
    applicable: true,
    n: 3,
    value: classified.value,
    ...classified.statusMeta,
    failedStep: classified.failedStep,
    cancellationRatio: classified.cancellationRatio,
    method: 'cofactor-3x3',
    lu,
  }
}

/**
 * Computes the determinant of a square matrix (1×1..6×6 and general n×n)
 * using finite-precision IEEE-754 floating-point evaluation.
 */
export function computeDeterminant(matrix) {
  const check = validateSquareMatrix(matrix)
  if (!check.valid) {
    return {
      applicable: false,
      isSquare: check.isSquare ?? false,
      rows: check.rows ?? null,
      cols: check.cols ?? null,
      reason: check.reason,
      value: null,
      singularityStatus: null,
      isSingular: null,
      isNearSingular: null,
      isInvertible: null,
      mathematicalInvertibility: null,
      numericalFailure: null,
      failureReason: null,
      isNumericallyUncertain: null,
      isNumericallyReliable: null,
      determinantRangeStatus: null,
      determinantSign: null,
      log10Abs: null,
      singularityNote: null,
      method: null,
      lu: null,
    }
  }

  const n = check.n
  if (n === 1) return compute1x1(matrix)
  if (n === 2) return compute2x2(matrix)
  if (n === 3) return compute3x3(matrix)

  const lu = decomposeLU(matrix)
  return {
    applicable: true,
    n,
    value: lu.value,
    singularityStatus: lu.singularityStatus,
    isSingular: lu.isSingular,
    isNearSingular: lu.isNearSingular,
    isInvertible: lu.isInvertible,
    mathematicalInvertibility: lu.mathematicalInvertibility,
    numericalFailure: lu.numericalFailure,
    failureReason: lu.failureReason,
    failedStep: lu.failedStep ?? null,
    isNumericallyUncertain: lu.isNumericallyUncertain,
    isNumericallyReliable: lu.isNumericallyReliable,
    determinantRangeStatus: lu.determinantRangeStatus,
    determinantSign: lu.determinantSign,
    log10Abs: lu.log10Abs,
    singularityNote: lu.singularityNote,
    minRelativePivot: lu.minRelativePivot,
    method: 'lu-decomposition',
    lu,
  }
}

export function getMinorSubmatrix(matrix, skipRow, skipCol) {
  return matrix
    .filter((_, rIdx) => rIdx !== skipRow)
    .map((row) => row.filter((__, cIdx) => cIdx !== skipCol))
}

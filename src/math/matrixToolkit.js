import { computeDeterminant, getMinorSubmatrix } from './determinant.js'
import { computeMatrixRank } from './matrixRank.js'
import { formatMathNumber, normalizeSignedZero } from './numberFormat.js'

export const TOOLKIT_OPERATIONS = [
  { id: 'transpose', label: 'Transpose (Aᵀ)', arity: 'unary', requiresSquare: false },
  { id: 'add', label: 'Add (A + B)', arity: 'binary', requiresSquare: false },
  { id: 'subtract', label: 'Subtract (A − B)', arity: 'binary', requiresSquare: false },
  { id: 'multiply', label: 'Multiply (A · B)', arity: 'binary', requiresSquare: false },
  { id: 'scale', label: 'Scalar Multiply (k · A)', arity: 'scalar', requiresSquare: false },
  { id: 'inverse', label: 'Inverse (A⁻¹)', arity: 'unary', requiresSquare: true },
  { id: 'trace', label: 'Trace (tr(A))', arity: 'unary', requiresSquare: true },
  { id: 'determinant', label: 'Determinant (det(A))', arity: 'unary', requiresSquare: true },
  { id: 'minorsCofactors', label: 'Minors & Cofactors', arity: 'unary', requiresSquare: true },
  { id: 'adjugate', label: 'Classical Adjugate (adj(A))', arity: 'unary', requiresSquare: true },
]

function validateMatrix(matrix, name = 'A') {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { valid: false, reason: `Matrix ${name} must be a non-empty 2D array.` }
  }

  const rows = matrix.length
  const cols = Array.isArray(matrix[0]) ? matrix[0].length : 0

  if (cols === 0) {
    return { valid: false, reason: `Matrix ${name} cannot have empty rows.` }
  }

  for (let r = 0; r < rows; r += 1) {
    if (!Array.isArray(matrix[r]) || matrix[r].length !== cols) {
      return {
        valid: false,
        reason: `All rows of Matrix ${name} must share the same column count.`,
      }
    }

    for (let c = 0; c < cols; c += 1) {
      const val = matrix[r][c]

      if (typeof val !== 'number' || !Number.isFinite(val)) {
        return {
          valid: false,
          reason: `Non-finite or invalid entry in Matrix ${name} at (${r + 1}, ${c + 1}).`,
        }
      }
    }
  }

  return { valid: true, rows, cols }
}

function cloneRealMatrix(matrix) {
  return matrix.map((row) => row.map((v) => normalizeSignedZero(v)))
}

function getInfNorm(matrix) {
  let maxRow = 0

  for (let r = 0; r < matrix.length; r += 1) {
    let rowSum = 0

    for (let c = 0; c < matrix[r].length; c += 1) {
      rowSum += Math.abs(matrix[r][c])
    }

    if (rowSum > maxRow) maxRow = rowSum
  }

  return maxRow
}

function buildErrorResult(opId, status, reason) {
  return {
    operation: opId,
    status,
    resultKind: 'none',
    resultMatrix: null,
    secondaryMatrix: null,
    scalarValue: null,
    formula: '',
    explanation: reason,
    steps: [],
    reliabilityStatus: status === 'numerical-failure' ? 'numerical-failure' : 'uncertain',
    reliabilityNotes: [reason],
    canApplyToCanonical: false,
  }
}

export function transposeMatrix(matrixA) {
  const checkA = validateMatrix(matrixA, 'A')

  if (!checkA.valid) return buildErrorResult('transpose', 'invalid', checkA.reason)

  const A = cloneRealMatrix(matrixA)
  const { rows, cols } = checkA

  const result = Array.from({ length: cols }, (_, r) =>
    Array.from({ length: rows }, (__, c) => A[c][r])
  )

  return {
    operation: 'transpose',
    status: 'ok',
    resultKind: 'matrix',
    resultMatrix: result,
    secondaryMatrix: null,
    scalarValue: null,
    outputDimensions: { rows: cols, cols: rows },
    formula: `(Aᵀ)_{ij} = A_{ji}`,
    explanation: `Reflected ${rows}×${cols} matrix A across its main diagonal to form a ${cols}×${rows} real transpose Aᵀ.`,
    steps: [
      {
        label: 'Dimension Map',
        detail: `ℝ^{${rows}×${cols}} → ℝ^{${cols}×${rows}} (rows and columns swap indices).`,
      },
      {
        label: 'Diagonal Preserved',
        detail: 'Diagonal entries A_{ii} remain fixed while every off-diagonal A_{ji} moves to (i, j).',
      },
    ],
    reliabilityStatus: 'reliable',
    reliabilityNotes: ['Transpose rearranges entries without rounding or floating-point arithmetic.'],
    canApplyToCanonical: true,
  }
}

export function addMatrices(matrixA, matrixB) {
  const checkA = validateMatrix(matrixA, 'A')
  if (!checkA.valid) return buildErrorResult('add', 'invalid', checkA.reason)

  const checkB = validateMatrix(matrixB, 'B')
  if (!checkB.valid) return buildErrorResult('add', 'invalid', checkB.reason)

  if (checkA.rows !== checkB.rows || checkA.cols !== checkB.cols) {
    return buildErrorResult(
      'add',
      'dimension-mismatch',
      `Matrix addition A + B requires identical dimensions, but A is ${checkA.rows}×${checkA.cols} and B is ${checkB.rows}×${checkB.cols}.`
    )
  }

  const { rows, cols } = checkA
  const result = Array.from({ length: rows }, () => Array(cols).fill(0))

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const sum = matrixA[r][c] + matrixB[r][c]

      if (!Number.isFinite(sum)) {
        return buildErrorResult(
          'add',
          'numerical-failure',
          `Overflow adding entry (${r + 1}, ${c + 1}) in IEEE-754 double precision.`
        )
      }

      result[r][c] = normalizeSignedZero(sum)
    }
  }

  return {
    operation: 'add',
    status: 'ok',
    resultKind: 'matrix',
    resultMatrix: result,
    secondaryMatrix: null,
    scalarValue: null,
    outputDimensions: { rows, cols },
    formula: '(A + B)_{ij} = A_{ij} + B_{ij}',
    explanation: `Added corresponding entries across matching ${rows}×${cols} matrices A and B.`,
    steps: [
      {
        label: 'Compatibility',
        detail: `Both A and B have dimension ${rows}×${cols}; entrywise addition is valid.`,
      },
      {
        label: 'Computation',
        detail: 'Each output entry (i, j) equals A_{ij} + B_{ij}.',
      },
    ],
    reliabilityStatus: 'reliable',
    reliabilityNotes: ['Computed entrywise in IEEE-754 double precision without intermediate division.'],
    canApplyToCanonical: true,
  }
}

export function subtractMatrices(matrixA, matrixB) {
  const checkA = validateMatrix(matrixA, 'A')
  if (!checkA.valid) return buildErrorResult('subtract', 'invalid', checkA.reason)

  const checkB = validateMatrix(matrixB, 'B')
  if (!checkB.valid) return buildErrorResult('subtract', 'invalid', checkB.reason)

  if (checkA.rows !== checkB.rows || checkA.cols !== checkB.cols) {
    return buildErrorResult(
      'subtract',
      'dimension-mismatch',
      `Matrix subtraction A − B requires identical dimensions, but A is ${checkA.rows}×${checkA.cols} and B is ${checkB.rows}×${checkB.cols}.`
    )
  }

  const { rows, cols } = checkA
  const result = Array.from({ length: rows }, () => Array(cols).fill(0))

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const diff = matrixA[r][c] - matrixB[r][c]

      if (!Number.isFinite(diff)) {
        return buildErrorResult(
          'subtract',
          'numerical-failure',
          `Overflow subtracting entry (${r + 1}, ${c + 1}) in IEEE-754 double precision.`
        )
      }

      result[r][c] = normalizeSignedZero(diff)
    }
  }

  return {
    operation: 'subtract',
    status: 'ok',
    resultKind: 'matrix',
    resultMatrix: result,
    secondaryMatrix: null,
    scalarValue: null,
    outputDimensions: { rows, cols },
    formula: '(A − B)_{ij} = A_{ij} − B_{ij}',
    explanation: `Subtracted B entrywise from ${rows}×${cols} matrix A.`,
    steps: [
      {
        label: 'Compatibility',
        detail: `Both A and B have dimension ${rows}×${cols}; entrywise subtraction is valid.`,
      },
      {
        label: 'Computation',
        detail: 'Each output entry (i, j) equals A_{ij} − B_{ij}.',
      },
    ],
    reliabilityStatus: 'reliable',
    reliabilityNotes: ['Computed entrywise in IEEE-754 double precision.'],
    canApplyToCanonical: true,
  }
}

export function multiplyMatrices(matrixA, matrixB) {
  const checkA = validateMatrix(matrixA, 'A')
  if (!checkA.valid) return buildErrorResult('multiply', 'invalid', checkA.reason)

  const checkB = validateMatrix(matrixB, 'B')
  if (!checkB.valid) return buildErrorResult('multiply', 'invalid', checkB.reason)

  if (checkA.cols !== checkB.rows) {
    return buildErrorResult(
      'multiply',
      'dimension-mismatch',
      `Matrix product A·B requires cols(A) = rows(B), but A is ${checkA.rows}×${checkA.cols} (cols=${checkA.cols}) and B is ${checkB.rows}×${checkB.cols} (rows=${checkB.rows}).`
    )
  }

  const rows = checkA.rows
  const inner = checkA.cols
  const cols = checkB.cols
  const result = Array.from({ length: rows }, () => Array(cols).fill(0))

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      let acc = 0

      for (let k = 0; k < inner; k += 1) {
        const prod = matrixA[r][k] * matrixB[k][c]

        if (!Number.isFinite(prod)) {
          return buildErrorResult(
            'multiply',
            'numerical-failure',
            `Intermediate overflow multiplying row ${r + 1} by column ${c + 1}.`
          )
        }

        acc += prod

        if (!Number.isFinite(acc)) {
          return buildErrorResult(
            'multiply',
            'numerical-failure',
            `Sum overflow accumulating inner product at (${r + 1}, ${c + 1}).`
          )
        }
      }

      result[r][c] = normalizeSignedZero(acc)
    }
  }

  return {
    operation: 'multiply',
    status: 'ok',
    resultKind: 'matrix',
    resultMatrix: result,
    secondaryMatrix: null,
    scalarValue: null,
    outputDimensions: { rows, cols },
    formula: `(A·B)_{ij} = ∑_{k=1}^{${inner}} A_{ik} B_{kj}`,
    explanation: `Multiplied (${rows}×${inner}) matrix A by (${inner}×${cols}) matrix B to produce a (${rows}×${cols}) matrix.`,
    steps: [
      {
        label: 'Inner Dimension Match',
        detail: `cols(A) = ${inner} matches rows(B) = ${inner}; output shape is ${rows}×${cols}.`,
      },
      {
        label: 'Dot Products',
        detail: `Each entry (i, j) computes the length-${inner} dot product of row i of A with column j of B.`,
      },
    ],
    reliabilityStatus: 'reliable',
    reliabilityNotes: ['Computed in IEEE-754 double precision without mutating A or B.'],
    canApplyToCanonical: true,
  }
}

export function scaleMatrix(matrixA, scalar) {
  const checkA = validateMatrix(matrixA, 'A')
  if (!checkA.valid) return buildErrorResult('scale', 'invalid', checkA.reason)

  if (typeof scalar !== 'number' || !Number.isFinite(scalar)) {
    return buildErrorResult('scale', 'invalid', 'Scalar multiplier k must be a finite real number.')
  }

  const { rows, cols } = checkA
  const result = Array.from({ length: rows }, () => Array(cols).fill(0))

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const scaled = matrixA[r][c] * scalar

      if (!Number.isFinite(scaled)) {
        return buildErrorResult(
          'scale',
          'numerical-failure',
          `Overflow scaling entry (${r + 1}, ${c + 1}) by k = ${formatMathNumber(scalar)}.`
        )
      }

      result[r][c] = normalizeSignedZero(scaled)
    }
  }

  return {
    operation: 'scale',
    status: 'ok',
    resultKind: 'matrix',
    resultMatrix: result,
    secondaryMatrix: null,
    scalarValue: normalizeSignedZero(scalar),
    outputDimensions: { rows, cols },
    formula: `(kA)_{ij} = (${formatMathNumber(scalar, 6)}) · A_{ij}`,
    explanation: `Multiplied every entry of ${rows}×${cols} matrix A by scalar k = ${formatMathNumber(scalar, 6)}.`,
    steps: [
      {
        label: 'Uniform Entry Scaling',
        detail: `Every entry scales proportionally by k = ${formatMathNumber(scalar, 6)}, preserving dimensions ${rows}×${cols}.`,
      },
    ],
    reliabilityStatus: 'reliable',
    reliabilityNotes: ['Computed entrywise in IEEE-754 double precision.'],
    canApplyToCanonical: true,
  }
}

export function computeTrace(matrixA) {
  const checkA = validateMatrix(matrixA, 'A')
  if (!checkA.valid) return buildErrorResult('trace', 'invalid', checkA.reason)

  const { rows, cols } = checkA

  if (rows !== cols) {
    return buildErrorResult(
      'trace',
      'unsupported-shape',
      `Matrix trace requires a square n×n matrix, but A is ${rows}×${cols}.`
    )
  }

  const diagonal = []
  let sum = 0

  for (let i = 0; i < rows; i += 1) {
    const d = normalizeSignedZero(matrixA[i][i])
    diagonal.push(d)
    sum += d

    if (!Number.isFinite(sum)) {
      return buildErrorResult('trace', 'numerical-failure', 'Trace summation overflowed IEEE-754 double precision.')
    }
  }

  const traceVal = normalizeSignedZero(sum)

  return {
    operation: 'trace',
    status: 'ok',
    resultKind: 'scalar',
    resultMatrix: null,
    secondaryMatrix: null,
    scalarValue: traceVal,
    diagonalEntries: diagonal,
    outputDimensions: { rows: 1, cols: 1 },
    formula: `tr(A) = ∑_{i=1}^{${rows}} A_{ii} = ${diagonal.map((v) => formatMathNumber(v, 5)).join(' + ')}`,
    explanation: `Summed the ${rows} main diagonal entries of square matrix A.`,
    steps: [
      {
        label: 'Diagonal Terms',
        detail: `[${diagonal.map((v) => formatMathNumber(v, 5)).join(', ')}]`,
      },
      {
        label: 'Trace Sum',
        detail: `tr(A) = ${formatMathNumber(traceVal, 8)}`,
      },
    ],
    reliabilityStatus: 'reliable',
    reliabilityNotes: ['Trace equals the sum of eigenvalues (counted with algebraic multiplicity).'],
    canApplyToCanonical: false,
  }
}

export function computeToolkitDeterminant(matrixA) {
  const checkA = validateMatrix(matrixA, 'A')
  if (!checkA.valid) return buildErrorResult('determinant', 'invalid', checkA.reason)

  if (checkA.rows !== checkA.cols) {
    return buildErrorResult(
      'determinant',
      'unsupported-shape',
      `Determinant requires a square n×n matrix, but A is ${checkA.rows}×${checkA.cols}.`
    )
  }

  const detResult = computeDeterminant(matrixA)

  if (detResult.numericalFailure) {
    return buildErrorResult(
      'determinant',
      'numerical-failure',
      detResult.failureReason || 'Determinant computation encountered intermediate overflow.'
    )
  }

  const reliabilityStatus = detResult.isNumericallyReliable ? 'reliable' : 'uncertain'

  const rangeNote =
    detResult.determinantRangeStatus === 'underflow' || detResult.determinantRangeStatus === 'overflow'
      ? `Scalar range status: ${detResult.determinantRangeStatus} (log10|det| ≈ ${formatMathNumber(detResult.log10Abs, 5)}).`
      : null

  return {
    operation: 'determinant',
    status: 'ok',
    resultKind: 'scalar',
    resultMatrix: null,
    secondaryMatrix: null,
    scalarValue: detResult.value,
    determinantDetails: detResult,
    outputDimensions: { rows: 1, cols: 1 },
    formula: `det(A) = ${formatMathNumber(detResult.value, 8)}`,
    explanation: `Delegated to DeterNova canonical determinant engine (${detResult.method}). Status: ${detResult.singularityStatus}.`,
    steps: [
      {
        label: 'Method',
        detail: `Computed via ${detResult.method} on ${checkA.rows}×${checkA.cols} matrix A.`,
      },
      {
        label: 'Classification',
        detail: `Singularity status: ${detResult.singularityStatus}.`,
      },
    ],
    reliabilityStatus,
    reliabilityNotes: [detResult.singularityNote, rangeNote].filter(Boolean),
    canApplyToCanonical: false,
  }
}

export function invertMatrix(matrixA) {
  const checkA = validateMatrix(matrixA, 'A')
  if (!checkA.valid) return buildErrorResult('inverse', 'invalid', checkA.reason)

  const n = checkA.rows

  if (n !== checkA.cols) {
    return buildErrorResult(
      'inverse',
      'unsupported-shape',
      `Matrix inverse requires a square n×n matrix, but A is ${checkA.rows}×${checkA.cols}.`
    )
  }

  const detResult = computeDeterminant(matrixA)

  if (detResult.numericalFailure) {
    return buildErrorResult(
      'inverse',
      'numerical-failure',
      detResult.failureReason || 'Determinant / LU analysis hit numerical overflow before inversion.'
    )
  }

  const rankResult = computeMatrixRank(matrixA)

  if (rankResult.numericalFailure) {
    return buildErrorResult(
      'inverse',
      'numerical-failure',
      rankResult.failureReason || 'Row reduction overflowed during rank check.'
    )
  }

  if (detResult.isSingular || rankResult.rank < n) {
    return buildErrorResult(
      'inverse',
      'singular',
      `Matrix A is singular (rank ${rankResult.rank} < ${n}) within IEEE-754 double precision; no matrix inverse A⁻¹ exists.`
    )
  }

  // Gauss-Jordan [A | I] with partial pivoting and per-row scale awareness
  const left = cloneRealMatrix(matrixA)

  const right = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => (r === c ? 1 : 0))
  )

  const rowScales = left.map((row) => Math.max(0, ...row.map((v) => Math.abs(v))))
  let swapCount = 0

  for (let col = 0; col < n; col += 1) {
    let bestRow = col
    let bestAbs = Math.abs(left[col][col])

    for (let r = col + 1; r < n; r += 1) {
      const cand = Math.abs(left[r][col])

      if (cand > bestAbs) {
        bestAbs = cand
        bestRow = r
      }
    }

    const cutoff = (rowScales[bestRow] || 1) * Number.EPSILON * n * 64

    if (bestAbs === 0 || bestAbs <= cutoff) {
      return buildErrorResult(
        'inverse',
        'singular',
        `Pivot at column ${col + 1} fell below scale-aware tolerance; matrix is singular or rank-deficient within IEEE-754 precision.`
      )
    }

    if (bestRow !== col) {
      const tmpL = left[col]
      left[col] = left[bestRow]
      left[bestRow] = tmpL

      const tmpR = right[col]
      right[col] = right[bestRow]
      right[bestRow] = tmpR

      const tmpS = rowScales[col]
      rowScales[col] = rowScales[bestRow]
      rowScales[bestRow] = tmpS

      swapCount += 1
    }

    const pivot = left[col][col]

    for (let c = 0; c < n; c += 1) {
      left[col][c] = c === col ? 1 : normalizeSignedZero(left[col][c] / pivot)
      right[col][c] = normalizeSignedZero(right[col][c] / pivot)

      if (!Number.isFinite(left[col][c]) || !Number.isFinite(right[col][c])) {
        return buildErrorResult(
          'inverse',
          'numerical-failure',
          `Non-finite quotient while scaling pivot row ${col + 1} during inversion.`
        )
      }
    }

    for (let r = 0; r < n; r += 1) {
      if (r === col) continue

      const factor = left[r][col]
      if (factor === 0) continue

      left[r][col] = 0

      for (let c = col + 1; c < n; c += 1) {
        const val = left[r][c] - factor * left[col][c]

        if (!Number.isFinite(val)) {
          return buildErrorResult(
            'inverse',
            'numerical-failure',
            `Intermediate overflow updating row ${r + 1} during Gauss-Jordan inversion.`
          )
        }

        left[r][c] = normalizeSignedZero(val)
      }

      for (let c = 0; c < n; c += 1) {
        const val = right[r][c] - factor * right[col][c]

        if (!Number.isFinite(val)) {
          return buildErrorResult(
            'inverse',
            'numerical-failure',
            `Intermediate overflow updating inverse row ${r + 1}.`
          )
        }

        right[r][c] = normalizeSignedZero(val)
      }
    }
  }

  // Residual verification: A * A⁻¹ ≈ I
  const productCheck = multiplyMatrices(matrixA, right)

  if (productCheck.status !== 'ok' || !productCheck.resultMatrix) {
    return buildErrorResult(
      'inverse',
      'numerical-failure',
      'Inverse verification A · A⁻¹ overflowed IEEE-754 double precision.'
    )
  }

  const residualMatrix = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) =>
      normalizeSignedZero(productCheck.resultMatrix[r][c] - (r === c ? 1 : 0))
    )
  )

  const residualInfNorm = normalizeSignedZero(getInfNorm(residualMatrix))
  const inverseInfNorm = getInfNorm(right)

  if (
    !Number.isFinite(inverseInfNorm) ||
    !Number.isFinite(residualInfNorm) ||
    residualInfNorm > 1e-3
  ) {
    return buildErrorResult(
      'inverse',
      'numerical-failure',
      `Inverse verification failed: non-finite values or severe residual (||A·A⁻¹ − I||_∞ = ${residualInfNorm}).`
    )
  }

  const isUncertain =
    detResult.isNearSingular ||
    !detResult.isNumericallyReliable ||
    rankResult.reliabilityStatus === 'uncertain' ||
    residualInfNorm > 1e-8

  const reliabilityStatus = isUncertain ? 'uncertain' : 'reliable'
  const notes = []

  if (detResult.isNearSingular) {
    notes.push(
      'Matrix is near-singular with heavy floating-point cancellation; computed inverse entries are highly sensitive to rounding.'
    )
  } else if (
    detResult.determinantRangeStatus === 'underflow' ||
    detResult.determinantRangeStatus === 'overflow'
  ) {
    notes.push(
      `Determinant range is ${detResult.determinantRangeStatus}, but full-rank pivots allowed Gauss-Jordan inversion with residual ${residualInfNorm.toExponential(2)}.`
    )
  } else {
    notes.push(
      `Verified ||A · A⁻¹ − I||_∞ = ${residualInfNorm.toExponential(2)} across ${swapCount} row swap${swapCount === 1 ? '' : 's'}.`
    )
  }

  return {
    operation: 'inverse',
    status: 'ok',
    resultKind: 'matrix',
    resultMatrix: right,
    secondaryMatrix: null,
    scalarValue: null,
    outputDimensions: { rows: n, cols: n },
    verificationResidual: residualInfNorm,
    formula: '[A | I] → [I | A⁻¹]',
    explanation: `Inverted nonsingular ${n}×${n} matrix A via partial-pivoting Gauss-Jordan elimination.`,
    steps: [
      {
        label: 'Invertibility Check',
        detail: `det(A) status: ${detResult.singularityStatus}; rank(A) = ${rankResult.rank}.`,
      },
      {
        label: 'Gauss-Jordan Elimination',
        detail: `Reduced [A | I_${n}] to [I_${n} | A⁻¹] (${swapCount} row swap${swapCount === 1 ? '' : 's'}).`,
      },
      {
        label: 'Verification Residual',
        detail: `||A · A⁻¹ − I||_∞ = ${residualInfNorm.toExponential(2)}`,
      },
    ],
    reliabilityStatus,
    reliabilityNotes: notes,
    canApplyToCanonical: true,
  }
}

export function computeMinorsAndCofactors(matrixA) {
  const checkA = validateMatrix(matrixA, 'A')
  if (!checkA.valid) return buildErrorResult('minorsCofactors', 'invalid', checkA.reason)

  const n = checkA.rows

  if (n !== checkA.cols) {
    return buildErrorResult(
      'minorsCofactors',
      'unsupported-shape',
      `Minors and cofactors require a square n×n matrix, but A is ${checkA.rows}×${checkA.cols}.`
    )
  }

  if (n === 1) {
    return {
      operation: 'minorsCofactors',
      status: 'ok',
      resultKind: 'matrix-pair',
      resultMatrix: [[1]],
      secondaryMatrix: [[1]],
      resultLabel: 'Cofactor Matrix C =',
      secondaryLabel: 'Minors Matrix M =',
      scalarValue: null,
      outputDimensions: { rows: 1, cols: 1 },
      formula: 'M₁₁ = 1, C₁₁ = 1 (0×0 empty minor convention)',
      explanation: 'For a 1×1 matrix, the single 0×0 submatrix determinant is defined as 1.',
      steps: [
        {
          label: '1×1 Convention',
          detail: 'M₁₁ = det([]) = 1, C₁₁ = (+1)·M₁₁ = 1.',
        },
      ],
      reliabilityStatus: 'reliable',
      reliabilityNotes: ['Computed exactly under the 0×0 empty-minor convention.'],
      canApplyToCanonical: true,
    }
  }

  const minors = Array.from({ length: n }, () => Array(n).fill(0))
  const cofactors = Array.from({ length: n }, () => Array(n).fill(0))
  let anyUncertain = false

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const sub = getMinorSubmatrix(matrixA, r, c)
      const subDet = computeDeterminant(sub)

      if (subDet.numericalFailure || !Number.isFinite(subDet.value)) {
        return buildErrorResult(
          'minorsCofactors',
          'numerical-failure',
          `Minor determinant M_{${r + 1},${c + 1}} failed or overflowed IEEE-754 double precision.`
        )
      }

      if (!subDet.isNumericallyReliable || subDet.determinantRangeStatus === 'underflow') {
        anyUncertain = true
      }

      const mVal = normalizeSignedZero(subDet.value)
      const sign = (r + c) % 2 === 0 ? 1 : -1

      minors[r][c] = mVal
      cofactors[r][c] = normalizeSignedZero(sign * mVal)
    }
  }

  return {
    operation: 'minorsCofactors',
    status: 'ok',
    resultKind: 'matrix-pair',
    resultMatrix: cofactors,
    secondaryMatrix: minors,
    resultLabel: 'Cofactor Matrix C =',
    secondaryLabel: 'Minors Matrix M =',
    scalarValue: null,
    outputDimensions: { rows: n, cols: n },
    formula: 'C_{ij} = (−1)^{i+j} M_{ij},  M_{ij} = det(A_{-i,-j})',
    explanation: `Computed all ${n * n} minor determinants M_{ij} using the canonical determinant engine and applied checkerboard signs (−1)^{i+j} for cofactor matrix C.`,
    steps: [
      {
        label: 'Minor Extraction',
        detail: `Formed ${n * n} submatrices of size ${n - 1}×${n - 1} by deleting row i and column j.`,
      },
      {
        label: 'Checkerboard Signs',
        detail: 'Multiplied each minor M_{ij} by (−1)^{i+j} to obtain cofactor matrix C.',
      },
    ],
    reliabilityStatus: anyUncertain ? 'uncertain' : 'reliable',
    reliabilityNotes: [
      anyUncertain
        ? 'One or more minor determinants flagged near-singular or range-limit sensitivity.'
        : `All ${n * n} minor submatrices evaluated reliably via DeterNova determinant engine.`,
    ],
    canApplyToCanonical: true,
  }
}

export function computeAdjugate(matrixA) {
  const mc = computeMinorsAndCofactors(matrixA)

  if (mc.status !== 'ok') {
    return {
      ...mc,
      operation: 'adjugate',
      explanation: mc.explanation.replace('Minors and cofactors', 'Classical adjugate'),
    }
  }

  const cofactors = mc.resultMatrix
  const adj = transposeMatrix(cofactors).resultMatrix
  const n = adj.length

  const detA = computeDeterminant(matrixA)
  let identityResidual = null

  const canVerifyIdentity =
    detA.applicable &&
    !detA.numericalFailure &&
    detA.isNumericallyReliable &&
    Number.isFinite(detA.value)

  if (canVerifyIdentity) {
    const prod = multiplyMatrices(matrixA, adj)

    if (prod.status === 'ok' && prod.resultMatrix) {
      const residualMatrix = Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (__, c) =>
          normalizeSignedZero(
            prod.resultMatrix[r][c] - (r === c ? detA.value : 0)
          )
        )
      )

      identityResidual = normalizeSignedZero(getInfNorm(residualMatrix))
    }
  }

  const identityVerified =
    identityResidual !== null &&
    Number.isFinite(identityResidual) &&
    identityResidual <= 1e-8

  const reliabilityStatus =
    mc.reliabilityStatus === 'uncertain' || !identityVerified
      ? 'uncertain'
      : 'reliable'

  return {
    operation: 'adjugate',
    status: 'ok',
    resultKind: 'matrix',
    resultMatrix: adj,
    secondaryMatrix: cofactors,
    resultLabel: 'adj(A) = Cᵀ =',
    secondaryLabel: 'Cofactor Matrix C =',
    scalarValue: null,
    outputDimensions: { rows: n, cols: n },
    identityResidual,
    formula: 'adj(A) = Cᵀ  (real classical adjoint; distinct from conjugate transpose A*)',
    explanation: `Computed the classical adjugate adj(A) by transposing the ${n}×${n} cofactor matrix C. Note: for real matrices A, adj(A) = Cᵀ differs from the conjugate transpose (Hermitian adjoint A*).`,
    steps: [
      {
        label: 'Cofactor Matrix C',
        detail: 'Computed C_{ij} = (−1)^{i+j} det(A_{-i,-j}).',
      },
      {
        label: 'Transpose Cofactors',
        detail: 'Transposed C to form classical adjugate adj(A) = Cᵀ.',
      },
      ...(identityVerified
        ? [
          {
            label: 'Adjugate Identity',
            detail: `Verified ||A · adj(A) − det(A)·I||_∞ = ${identityResidual.toExponential(2)}.`,
          },
        ]
        : []),
    ],
    reliabilityStatus,
    reliabilityNotes: [
      ...mc.reliabilityNotes,
      'Note: Adjugate refers strictly to Cᵀ, not conjugate transpose A*.',
      ...(identityVerified
        ? []
        : [
          'Adjugate identity could not be reliably verified; numerical result should be treated with caution.',
        ]),
    ],
    canApplyToCanonical: true,
  }
}

export function runToolkitOperation(operationId, matrixA, options = {}) {
  switch (operationId) {
    case 'transpose':
      return transposeMatrix(matrixA)
    case 'add':
      return addMatrices(matrixA, options.matrixB)
    case 'subtract':
      return subtractMatrices(matrixA, options.matrixB)
    case 'multiply':
      return multiplyMatrices(matrixA, options.matrixB)
    case 'scale':
      return scaleMatrix(matrixA, options.scalar)
    case 'inverse':
      return invertMatrix(matrixA)
    case 'trace':
      return computeTrace(matrixA)
    case 'determinant':
      return computeToolkitDeterminant(matrixA)
    case 'minorsCofactors':
      return computeMinorsAndCofactors(matrixA)
    case 'adjugate':
      return computeAdjugate(matrixA)
    default:
      return buildErrorResult(operationId, 'invalid', `Unknown matrix toolkit operation "${operationId}".`)
  }
}
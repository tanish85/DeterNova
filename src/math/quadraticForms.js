import { computeDeterminant } from './determinant.js'
import { computeEigenDecomposition } from './eigenvectors.js'
import { computeMatrixRank } from './matrixRank.js'
import { formatMathNumber, normalizeSignedZero } from './numberFormat.js'

function validateSquareMatrix(matrix) {
  if (!Array.isArray(matrix) || matrix.length === 0) {
    return { valid: false, reason: 'Matrix must be a non-empty 2D array.' }
  }

  const rows = matrix.length
  const cols = Array.isArray(matrix[0]) ? matrix[0].length : 0
  if (cols === 0) {
    return { valid: false, reason: 'Matrix rows cannot be empty.' }
  }

  for (let r = 0; r < rows; r += 1) {
    if (!Array.isArray(matrix[r]) || matrix[r].length !== cols) {
      return { valid: false, reason: 'All rows must share identical length.' }
    }
    for (let c = 0; c < cols; c += 1) {
      if (typeof matrix[r][c] !== 'number' || !Number.isFinite(matrix[r][c])) {
        return {
          valid: false,
          reason: `Non-finite or invalid entry at row ${r + 1}, column ${c + 1}.`,
        }
      }
    }
  }

  if (rows !== cols) {
    return {
      valid: false,
      unsupported: true,
      isSquare: false,
      rows,
      cols,
      reason: `Quadratic forms Q(x) = xᵀAx require a square n×n matrix (current size is ${rows}×${cols}).`,
    }
  }

  if (rows > 3) {
    return {
      valid: false,
      unsupported: true,
      isSquare: true,
      rows,
      cols,
      reason: `Quadratic forms currently support 1×1, 2×2, and 3×3 matrices. ${rows}×${cols} spectral classification is planned for a future phase.`,
    }
  }

  return { valid: true, n: rows }
}

function transposeMatrix(M) {
  const n = M.length
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => M[c][r])
  )
}

function multiplyRealMatrices(A, B) {
  const rows = A.length
  const inner = B.length
  const cols = B[0]?.length ?? 0
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (__, c) => {
      let sum = 0
      for (let k = 0; k < inner; k += 1) {
        sum += A[r][k] * B[k][c]
      }
      return normalizeSignedZero(sum)
    })
  )
}

function getInfNorm(M) {
  let maxRow = 0
  for (let r = 0; r < M.length; r += 1) {
    let rowSum = 0
    for (let c = 0; c < M[r].length; c += 1) {
      rowSum += Math.abs(M[r][c])
    }
    if (rowSum > maxRow) maxRow = rowSum
  }
  return maxRow
}

function getMaxAbsEntry(M) {
  let maxVal = 0
  for (let r = 0; r < M.length; r += 1) {
    for (let c = 0; c < M[r].length; c += 1) {
      const a = Math.abs(M[r][c])
      if (a > maxVal) maxVal = a
    }
  }
  return maxVal
}

function dotReal(a, b) {
  let sum = 0
  for (let i = 0; i < a.length; i += 1) {
    sum += a[i] * b[i]
  }
  return sum
}

function normReal(v) {
  let maxAbs = 0
  for (let i = 0; i < v.length; i += 1) {
    const a = Math.abs(v[i])
    if (a > maxAbs) maxAbs = a
  }
  if (maxAbs === 0) return 0
  let sumSq = 0
  for (let i = 0; i < v.length; i += 1) {
    const s = v[i] / maxAbs
    sumSq += s * s
  }
  return maxAbs * Math.sqrt(sumSq)
}

/**
 * Applies Modified Gram-Schmidt orthonormalization across eigenvectors (preserving
 * invariant eigenspaces for repeated eigenvalues) and adjusts final column sign so
 * det(P) = +1 (proper orthogonal rotation when n >= 2).
 */
function buildOrthonormalEigenbasis(eigenspaces, n) {
  const columns = []
  const eigenvalues = []

  for (const space of eigenspaces) {
    for (const vItem of space.vectors) {
      const vec = vItem.vector.map((z) => z.re)
      columns.push(vec)
      eigenvalues.push(normalizeSignedZero(space.eigenvalue.re))
    }
  }

  if (columns.length !== n) {
    return null
  }

  const orthCols = []
  for (let i = 0; i < columns.length; i += 1) {
    const w = [...columns[i]]
    for (let j = 0; j < orthCols.length; j += 1) {
      const proj = dotReal(w, orthCols[j])
      for (let k = 0; k < n; k += 1) {
        w[k] -= proj * orthCols[j][k]
      }
    }
    const len = normReal(w)
    if (!Number.isFinite(len) || len <= 1e-12) {
      return null
    }
    orthCols.push(w.map((val) => normalizeSignedZero(val / len)))
  }

  let P = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => orthCols[c][r])
  )

  if (n >= 2) {
    const detP = computeDeterminant(P)
    if (detP.applicable && typeof detP.value === 'number' && detP.value < 0) {
      for (let r = 0; r < n; r += 1) {
        P[r][n - 1] = normalizeSignedZero(-P[r][n - 1])
      }
    }
  }

  return { P, eigenvalues }
}

/**
 * Builds readable quadratic expression string Q(x) = Σ a_ii x_i^2 + Σ_{i<j} (a_ij + a_ji) x_i x_j
 */
export function formatQuadraticExpression(matrix, varPrefix = 'x') {
  const n = matrix.length
  const terms = []

  const pushTerm = (coeff, label) => {
    const c = normalizeSignedZero(coeff)
    if (!Number.isFinite(c) || c === 0) return
    const abs = Math.abs(c)
    const mag = abs === 1 ? '' : `${formatMathNumber(abs, 5)}`
    const termBody = `${mag}${label}`
    if (terms.length === 0) {
      terms.push(c < 0 ? `−${termBody}` : termBody)
    } else {
      terms.push(c < 0 ? `− ${termBody}` : `+ ${termBody}`)
    }
  }

  for (let i = 0; i < n; i += 1) {
    pushTerm(matrix[i][i], `${varPrefix}${i + 1}²`)
    for (let j = i + 1; j < n; j += 1) {
      pushTerm(matrix[i][j] + matrix[j][i], `${varPrefix}${i + 1}${varPrefix}${j + 1}`)
    }
  }

  return terms.length > 0 ? terms.join(' ') : '0'
}

function formatPrincipalAxesExpression(eigenvalues) {
  const terms = []
  eigenvalues.forEach((lam, idx) => {
    const c = normalizeSignedZero(lam)
    if (c === 0) return
    const abs = Math.abs(c)
    const mag = abs === 1 ? '' : `${formatMathNumber(abs, 5)}`
    const body = `${mag}y${idx + 1}²`
    if (terms.length === 0) {
      terms.push(c < 0 ? `−${body}` : body)
    } else {
      terms.push(c < 0 ? `− ${body}` : `+ ${body}`)
    }
  })
  return terms.length > 0 ? terms.join(' ') : '0'
}

function classifyEigenvalueSigns(eigenvalues, symmetricMatrix, rankResult) {
  const n = symmetricMatrix.length
  const matMaxAbs = getMaxAbsEntry(symmetricMatrix)
  const cancellationZeroTol =
    rankResult.rank < n || rankResult.hasToleranceZeroing
      ? 64 * Number.EPSILON * matMaxAbs
      : 0
  const nearZeroBand = 1e-10 * matMaxAbs

  let nPositive = 0
  let nNegative = 0
  let nZero = 0
  let hasNearZeroUncertainty = false

  const signs = eigenvalues.map((lam) => {
    const absLam = Math.abs(lam)
    if (absLam === 0 || (cancellationZeroTol > 0 && absLam <= cancellationZeroTol)) {
      if (absLam > 0) hasNearZeroUncertainty = true
      nZero += 1
      return 0
    }
    if (nearZeroBand > 0 && absLam <= nearZeroBand) {
      hasNearZeroUncertainty = true
    }
    if (lam > 0) {
      nPositive += 1
      return 1
    }
    nNegative += 1
    return -1
  })

  let classification = 'zero-form'
  let label = 'Zero Form'
  let description =
    'Q(x) = 0 identically for every vector x in ℝⁿ; the quadratic surface is completely flat.'

  if (nZero === n) {
    classification = 'zero-form'
    label = 'Zero Form'
  } else if (nPositive === n) {
    classification = 'positive-definite'
    label = 'Positive Definite'
    description =
      'Q(x) > 0 for every nonzero vector x. Level sets are strictly bounded concentric ellipses (2D) or ellipsoids (3D) around a strict minimum at the origin.'
  } else if (nNegative === n) {
    classification = 'negative-definite'
    label = 'Negative Definite'
    description =
      'Q(x) < 0 for every nonzero vector x. Level sets are strictly bounded concentric ellipses/ellipsoids inverted below a strict maximum at the origin.'
  } else if (nPositive > 0 && nNegative === 0 && nZero > 0) {
    classification = 'positive-semidefinite'
    label = 'Positive Semidefinite'
    description =
      'Q(x) ≥ 0 everywhere and Q(x) = 0 along a non-trivial nullspace valley. Curvature vanishes along zero-eigenvalue directions.'
  } else if (nNegative > 0 && nPositive === 0 && nZero > 0) {
    classification = 'negative-semidefinite'
    label = 'Negative Semidefinite'
    description =
      'Q(x) ≤ 0 everywhere and Q(x) = 0 along a non-trivial nullspace ridge.'
  } else {
    classification = 'indefinite'
    label = 'Indefinite (Saddle Form)'
    description =
      'Eigenvalues have mixed signs (both positive and negative), so Q(x) takes both signs cleanly—forming unbounded hyperbolas (2D) or hyperboloids/saddle sheets (3D).'
  }

  return {
    signs,
    inertia: { positive: nPositive, negative: nNegative, zero: nZero },
    signature: `(${nPositive}, ${nNegative}, ${nZero})`,
    classification,
    label,
    description,
    hasNearZeroUncertainty,
  }
}

/**
 * Pure quadratic forms engine supporting Q(x) = xᵀAx = xᵀA_s x for 1×1, 2×2, and 3×3
 * real square matrices, orthogonal diagonalization x = Py, and inertia classification.
 */
export function computeQuadraticForm(matrix) {
  const validation = validateSquareMatrix(matrix)
  if (!validation.valid) {
    return {
      status: validation.unsupported ? 'unsupported' : 'invalid',
      isSupported: false,
      rows: validation.rows ?? matrix?.length ?? 0,
      cols: validation.cols ?? matrix?.[0]?.length ?? 0,
      reason: validation.reason,
      reliabilityStatus: validation.unsupported ? 'unsupported' : 'numerical-failure',
      reliabilityNotes: [validation.reason],
      numericalFailure: !validation.unsupported,
    }
  }

  const n = validation.n
  const originalMatrix = matrix.map((row) =>
    row.map((v) => normalizeSignedZero(v))
  )

  let isOriginallySymmetric = true
  const symmetricMatrix = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => {
      if (originalMatrix[r][c] !== originalMatrix[c][r]) {
        isOriginallySymmetric = false
      }
      return normalizeSignedZero(0.5 * (originalMatrix[r][c] + originalMatrix[c][r]))
    })
  )

  // Check overflow in symmetrization step
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (!Number.isFinite(symmetricMatrix[r][c])) {
        return {
          status: 'numerical-failure',
          isSupported: true,
          dimension: n,
          rows: n,
          cols: n,
          originalMatrix,
          symmetricMatrix: null,
          isOriginallySymmetric,
          reliabilityStatus: 'numerical-failure',
          reliabilityNotes: ['Symmetrization (A + Aᵀ)/2 overflowed IEEE-754 double precision.'],
          numericalFailure: true,
        }
      }
    }
  }

  const eigenDecomp = computeEigenDecomposition(symmetricMatrix)
  if (!eigenDecomp.isSupported || eigenDecomp.status !== 'ok') {
    return {
      status: eigenDecomp.status,
      isSupported: eigenDecomp.isSupported,
      dimension: n,
      rows: n,
      cols: n,
      originalMatrix,
      symmetricMatrix,
      isOriginallySymmetric,
      eigenDecomposition: eigenDecomp,
      reliabilityStatus: eigenDecomp.reliabilityStatus,
      reliabilityNotes: eigenDecomp.reliabilityNotes,
      numericalFailure: eigenDecomp.numericalFailure,
    }
  }

  const basisOut = buildOrthonormalEigenbasis(eigenDecomp.eigenspaces, n)
  if (!basisOut) {
    return {
      status: 'numerical-failure',
      isSupported: true,
      dimension: n,
      rows: n,
      cols: n,
      originalMatrix,
      symmetricMatrix,
      isOriginallySymmetric,
      eigenDecomposition: eigenDecomp,
      reliabilityStatus: 'numerical-failure',
      reliabilityNotes: [
        'Failed to extract an orthonormal eigenbasis P for the symmetric matrix A_s.',
      ],
      numericalFailure: true,
    }
  }

  const { P, eigenvalues } = basisOut
  const PTranspose = transposeMatrix(P)
  const PtP = multiplyRealMatrices(PTranspose, P)
  const transformedD = multiplyRealMatrices(
    multiplyRealMatrices(PTranspose, symmetricMatrix),
    P
  )
  const expectedD = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => (r === c ? eigenvalues[r] : 0))
  )

  const orthDiff = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => PtP[r][c] - (r === c ? 1 : 0))
  )
  const orthogonalityError = normalizeSignedZero(getInfNorm(orthDiff))

  const diagDiff = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => transformedD[r][c] - expectedD[r][c])
  )
  const symNorm = getInfNorm(symmetricMatrix)
  const diagonalizationRelError = normalizeSignedZero(
    getInfNorm(diagDiff) / (symNorm > 0 ? symNorm : 1)
  )

  const rankResult = computeMatrixRank(symmetricMatrix)
  const determinantResult = computeDeterminant(symmetricMatrix)
  const classOut = classifyEigenvalueSigns(eigenvalues, symmetricMatrix, rankResult)

  const notes = [...eigenDecomp.reliabilityNotes]
  let reliabilityStatus = eigenDecomp.reliabilityStatus

  if (orthogonalityError > 1e-4 || diagonalizationRelError > 1e-4) {
    reliabilityStatus = 'numerical-failure'
    notes.push(
      `Orthogonal verification failed precision threshold (||PᵀP − I|| = ${orthogonalityError.toExponential(2)}).`
    )
  } else if (
    classOut.hasNearZeroUncertainty ||
    orthogonalityError > 1e-9 ||
    diagonalizationRelError > 1e-8 ||
    rankResult.reliabilityStatus === 'uncertain'
  ) {
    if (reliabilityStatus === 'reliable') {
      reliabilityStatus = 'uncertain'
    }
    if (classOut.hasNearZeroUncertainty) {
      notes.push(
        'One or more eigenvalues lie near zero relative to matrix magnitude; definiteness boundary may be sensitive to IEEE-754 rounding.'
      )
    }
  }

  const rotationAngleDeg =
    n === 2
      ? normalizeSignedZero((Math.atan2(P[1][0], P[0][0]) * 180) / Math.PI)
      : null

  return {
    status: 'ok',
    isSupported: true,
    dimension: n,
    rows: n,
    cols: n,
    originalMatrix,
    symmetricMatrix,
    isOriginallySymmetric,
    expressionOriginal: formatQuadraticExpression(originalMatrix, 'x'),
    expressionSymmetric: formatQuadraticExpression(symmetricMatrix, 'x'),
    expressionPrincipalAxes: formatPrincipalAxesExpression(eigenvalues),
    characteristicPolynomial: eigenDecomp.characteristicPolynomial,
    eigenvalues,
    eigenspaces: eigenDecomp.eigenspaces,
    eigenDecomposition: eigenDecomp,
    ...classOut,
    rank: rankResult.rank,
    rankResult,
    determinantResult,
    matrixP: P,
    matrixD: expectedD,
    computedPtAsP: transformedD,
    computedPtP: PtP,
    orthogonalityError,
    diagonalizationRelError,
    rotationAngleDeg,
    reliabilityStatus,
    reliabilityNotes: [...new Set(notes)],
    numericalFailure: reliabilityStatus === 'numerical-failure',
  }
}

import {
  cAbs,
  cAdd,
  cDiv,
  cMul,
  cSub,
  complex,
  isFiniteComplex,
} from './complexMath.js'
import { computeEigenDecomposition } from './eigenvectors.js'
import { normalizeSignedZero } from './numberFormat.js'

function cloneComplexMatrix(mat) {
  return mat.map((row) => row.map((z) => complex(z.re, z.im)))
}

function multiplyComplexMatrices(A, B) {
  const rows = A.length
  const inner = B.length
  const cols = B[0]?.length ?? 0

  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (__, c) => {
      let acc = complex(0, 0)
      for (let k = 0; k < inner; k += 1) {
        acc = cAdd(acc, cMul(A[r][k], B[k][c]))
      }
      return acc
    })
  )
}

function getRealMatrixInfNorm(matrix) {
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

function getComplexMatrixInfNorm(mat) {
  let maxRow = 0
  for (let r = 0; r < mat.length; r += 1) {
    let rowSum = 0
    for (let c = 0; c < mat[r].length; c += 1) {
      rowSum += cAbs(mat[r][c])
    }
    if (rowSum > maxRow) maxRow = rowSum
  }
  return maxRow
}

/**
 * Inverts an n×n complex matrix P via Gauss-Jordan elimination on [P | I_n]
 * with partial pivoting. Tracks minimum relative pivot to detect near-singular P.
 */
function invertComplexMatrix(P) {
  const n = P.length
  const left = cloneComplexMatrix(P)
  const right = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => (r === c ? complex(1, 0) : complex(0, 0)))
  )

  const matNorm = Math.max(1e-30, getComplexMatrixInfNorm(left))
  let minRelativePivot = Infinity

  for (let col = 0; col < n; col += 1) {
    let bestRow = col
    let bestAbs = cAbs(left[col][col])

    for (let r = col + 1; r < n; r += 1) {
      const cand = cAbs(left[r][col])
      if (cand > bestAbs) {
        bestAbs = cand
        bestRow = r
      }
    }

    const relPivot = bestAbs / matNorm
    if (relPivot < minRelativePivot) {
      minRelativePivot = relPivot
    }

    if (bestAbs === 0 || relPivot <= Number.EPSILON * n * 32) {
      return {
        invertible: false,
        inverse: null,
        minRelativePivot,
        reason:
          'Eigenvector matrix P is singular or numerically rank-deficient within IEEE-754 precision.',
      }
    }

    if (bestRow !== col) {
      const tmpL = left[col]
      left[col] = left[bestRow]
      left[bestRow] = tmpL

      const tmpR = right[col]
      right[col] = right[bestRow]
      right[bestRow] = tmpR
    }

    const pivot = left[col][col]
    for (let c = 0; c < n; c += 1) {
      left[col][c] = c === col ? complex(1, 0) : cDiv(left[col][c], pivot)
      right[col][c] = cDiv(right[col][c], pivot)
      if (!isFiniteComplex(left[col][c]) || !isFiniteComplex(right[col][c])) {
        return {
          invertible: false,
          inverse: null,
          minRelativePivot,
          reason: 'Non-finite value encountered while inverting eigenvector matrix P.',
        }
      }
    }

    for (let r = 0; r < n; r += 1) {
      if (r === col) continue
      const factor = left[r][col]
      if (factor.re === 0 && factor.im === 0) continue

      left[r][col] = complex(0, 0)
      for (let c = col + 1; c < n; c += 1) {
        left[r][c] = cSub(left[r][c], cMul(factor, left[col][c]))
      }
      for (let c = 0; c < n; c += 1) {
        right[r][c] = cSub(right[r][c], cMul(factor, right[col][c]))
      }
    }
  }

  return {
    invertible: true,
    inverse: right,
    minRelativePivot,
    reason: null,
  }
}

/**
 * Pure diagonalization engine checking A = P D P⁻¹ for 1×1, 2×2, and 3×3 square matrices.
 * Reuses `computeEigenDecomposition` cleanly without duplicating eigenvalue/eigenvector math.
 */
export function computeDiagonalization(matrix) {
  const eigenDecomp = computeEigenDecomposition(matrix)

  if (!eigenDecomp.isSupported || eigenDecomp.status !== 'ok') {
    return {
      status: eigenDecomp.status,
      isSupported: eigenDecomp.isSupported,
      dimension: eigenDecomp.dimension ?? eigenDecomp.rows ?? 0,
      rows: eigenDecomp.rows ?? 0,
      cols: eigenDecomp.cols ?? 0,
      reason: eigenDecomp.reason,
      eigenDecomposition: eigenDecomp,
      diagonalizationType: eigenDecomp.status === 'unsupported' ? 'unsupported' : 'numerical-failure',
      isDiagonalizableOverR: false,
      isDiagonalizableOverC: false,
      matrixP: null,
      matrixD: null,
      matrixPInverse: null,
      reconstructedMatrix: null,
      reconstructionAbsError: null,
      reconstructionRelError: null,
      maxImaginaryLeak: null,
      reliabilityStatus: eigenDecomp.reliabilityStatus,
      reliabilityNotes: eigenDecomp.reliabilityNotes,
      numericalFailure: eigenDecomp.numericalFailure,
    }
  }

  const n = eigenDecomp.dimension
  const originalMatrix = eigenDecomp.originalMatrix
  const hasComplex = eigenDecomp.hasComplexEigenvalues
  const notes = [...eigenDecomp.reliabilityNotes]

  // Check if geometric multiplicities sum to dimension n (necessary & sufficient for A = PDP⁻¹)
  if (!eigenDecomp.isDiagonalizable) {
    const missingCount = n - eigenDecomp.totalGeometricMultiplicity
    notes.push(
      `Total geometric multiplicity (${eigenDecomp.totalGeometricMultiplicity}) is less than dimension ${n}; ${missingCount} independent eigenvector${missingCount === 1 ? ' is' : 's are'} missing.`
    )
    return {
      status: 'ok',
      isSupported: true,
      dimension: n,
      rows: n,
      cols: n,
      originalMatrix,
      eigenDecomposition: eigenDecomp,
      diagonalizationType: 'not-diagonalizable',
      isDiagonalizableOverR: false,
      isDiagonalizableOverC: false,
      reason:
        'Matrix is defective: at least one eigenvalue has geometric multiplicity strictly less than its algebraic multiplicity, so no invertible eigenbasis matrix P exists.',
      matrixP: null,
      matrixD: null,
      matrixPInverse: null,
      reconstructedMatrix: null,
      reconstructionAbsError: null,
      reconstructionRelError: null,
      maxImaginaryLeak: null,
      reliabilityStatus: eigenDecomp.reliabilityStatus,
      reliabilityNotes: [...new Set(notes)],
      numericalFailure: false,
    }
  }

  // Assemble columns of P (eigenvectors) and diagonal entries of D (eigenvalues)
  const columnsP = []
  const diagEigenvalues = []

  for (const space of eigenDecomp.eigenspaces) {
    for (const vItem of space.vectors) {
      columnsP.push(vItem.vector)
      diagEigenvalues.push(space.eigenvalue)
    }
  }

  if (columnsP.length !== n) {
    return {
      status: 'numerical-failure',
      isSupported: true,
      dimension: n,
      rows: n,
      cols: n,
      originalMatrix,
      eigenDecomposition: eigenDecomp,
      diagonalizationType: 'numerical-failure',
      isDiagonalizableOverR: false,
      isDiagonalizableOverC: false,
      reason: 'Could not assemble a full set of n eigenbasis columns reliably.',
      matrixP: null,
      matrixD: null,
      matrixPInverse: null,
      reconstructedMatrix: null,
      reconstructionAbsError: null,
      reconstructionRelError: null,
      maxImaginaryLeak: null,
      reliabilityStatus: 'numerical-failure',
      reliabilityNotes: [
        'Eigenbasis assembly failed; P and D were not fabricated.',
      ],
      numericalFailure: true,
    }
  }

  const matrixP = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) =>
      complex(columnsP[c][r].re, columnsP[c][r].im)
    )
  )

  const matrixD = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) =>
      r === c
        ? complex(diagEigenvalues[r].re, diagEigenvalues[r].im)
        : complex(0, 0)
    )
  )

  const invOut = invertComplexMatrix(matrixP)
  if (!invOut.invertible || !invOut.inverse) {
    notes.push(invOut.reason)
    return {
      status: 'ok',
      isSupported: true,
      dimension: n,
      rows: n,
      cols: n,
      originalMatrix,
      eigenDecomposition: eigenDecomp,
      diagonalizationType: 'not-diagonalizable',
      isDiagonalizableOverR: false,
      isDiagonalizableOverC: false,
      reason:
        invOut.reason ||
        'Eigenvector columns are linearly dependent or ill-conditioned within double precision.',
      matrixP,
      matrixD,
      matrixPInverse: null,
      reconstructedMatrix: null,
      reconstructionAbsError: null,
      reconstructionRelError: null,
      maxImaginaryLeak: null,
      reliabilityStatus: 'uncertain',
      reliabilityNotes: [...new Set(notes)],
      numericalFailure: false,
    }
  }

  const matrixPInverse = invOut.inverse
  const pd = multiplyComplexMatrices(matrixP, matrixD)
  const reconstructedComplex = multiplyComplexMatrices(pd, matrixPInverse)

  // Verify A ≈ P D P⁻¹
  const normA = getRealMatrixInfNorm(originalMatrix)
  let maxDiffAbs = 0
  let maxImagLeak = 0

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const entry = reconstructedComplex[r][c]
      if (!isFiniteComplex(entry)) {
        return {
          status: 'numerical-failure',
          isSupported: true,
          dimension: n,
          rows: n,
          cols: n,
          originalMatrix,
          eigenDecomposition: eigenDecomp,
          diagonalizationType: 'numerical-failure',
          isDiagonalizableOverR: false,
          isDiagonalizableOverC: false,
          reason: 'Non-finite entry encountered computing P D P⁻¹.',
          matrixP,
          matrixD,
          matrixPInverse,
          reconstructedMatrix: null,
          reconstructionAbsError: Infinity,
          reconstructionRelError: Infinity,
          maxImaginaryLeak: Infinity,
          reliabilityStatus: 'numerical-failure',
          reliabilityNotes: ['Reconstruction overflowed IEEE-754 finite numbers.'],
          numericalFailure: true,
        }
      }

      const diff = Math.hypot(entry.re - originalMatrix[r][c], entry.im)
      if (diff > maxDiffAbs) maxDiffAbs = diff
      if (Math.abs(entry.im) > maxImagLeak) maxImagLeak = Math.abs(entry.im)
    }
  }

  // Row-sum based infinity error relative to ||A||_∞
  let diffInfNorm = 0
  for (let r = 0; r < n; r += 1) {
    let rowSum = 0
    for (let c = 0; c < n; c += 1) {
      const entry = reconstructedComplex[r][c]
      rowSum += Math.hypot(entry.re - originalMatrix[r][c], entry.im)
    }
    if (rowSum > diffInfNorm) diffInfNorm = rowSum
  }

  const denom = normA > 0 ? normA : 1
  const reconstructionRelError = normalizeSignedZero(diffInfNorm / denom)

  let reliabilityStatus = eigenDecomp.reliabilityStatus
  if (reconstructionRelError > 1e-4) {
    reliabilityStatus = 'numerical-failure'
    notes.push(
      `Reconstruction error ||P D P⁻¹ − A||_rel (${reconstructionRelError.toExponential(2)}) indicates severe ill-conditioning of eigenbasis P.`
    )
  } else if (
    reconstructionRelError > 1e-8 ||
    invOut.minRelativePivot < 1e-6
  ) {
    if (reliabilityStatus === 'reliable') {
      reliabilityStatus = 'uncertain'
    }
    notes.push(
      `Eigenbasis P is skewed (min relative pivot ${invOut.minRelativePivot.toExponential(2)}), yielding reconstruction residual ${reconstructionRelError.toExponential(2)}.`
    )
  } else if (hasComplex) {
    notes.push(
      `Complex diagonalization verified over ℂ with relative reconstruction residual ${reconstructionRelError.toExponential(2)}; real diagonalization over ℝ is impossible because complex eigenvalues exist.`
    )
  } else {
    notes.push(
      `Real diagonalization A = P D P⁻¹ verified with relative reconstruction residual ${reconstructionRelError.toExponential(2)}.`
    )
  }

  const isDiagonalizableOverR = !hasComplex && reliabilityStatus !== 'numerical-failure'
  const isDiagonalizableOverC = reliabilityStatus !== 'numerical-failure'
  const diagonalizationType =
    reliabilityStatus === 'numerical-failure'
      ? 'numerical-failure'
      : hasComplex
        ? 'complex-only'
        : 'real'

  return {
    status: 'ok',
    isSupported: true,
    dimension: n,
    rows: n,
    cols: n,
    originalMatrix,
    eigenDecomposition: eigenDecomp,
    diagonalizationType,
    isDiagonalizableOverR,
    isDiagonalizableOverC,
    reason: hasComplex
      ? 'Real diagonalization is impossible because matrix A has non-real complex conjugate eigenvalues; complex diagonalization A = P D P⁻¹ holds over ℂ.'
      : 'Matrix A possesses n linearly independent real eigenvectors and is diagonalizable over ℝ.',
    matrixP,
    matrixD,
    matrixPInverse,
    reconstructedMatrix: reconstructedComplex,
    reconstructionAbsError: normalizeSignedZero(maxDiffAbs),
    reconstructionRelError,
    maxImaginaryLeak: normalizeSignedZero(maxImagLeak),
    eigenbasisConditionPivot: invOut.minRelativePivot,
    reliabilityStatus,
    reliabilityNotes: [...new Set(notes)],
    numericalFailure: reliabilityStatus === 'numerical-failure',
  }
}

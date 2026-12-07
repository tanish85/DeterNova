import {
  cAbs,
  cConj,
  cDiv,
  cMul,
  cScale,
  cSub,
  cVecNorm,
  complex,
  computeEigenResidual,
  isFiniteComplex,
} from './complexMath.js'
import { computeEigenvalues } from './eigenvalues.js'
import { normalizeSignedZero } from './numberFormat.js'

function cloneComplexMatrix(mat) {
  return mat.map((row) => row.map((z) => complex(z.re, z.im)))
}

function buildShiftedMatrixComplex(B, lambdaScaled) {
  const n = B.length
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) =>
      r === c
        ? complex(B[r][c] - lambdaScaled.re, -lambdaScaled.im)
        : complex(B[r][c], 0)
    )
  )
}

function computeRowInfinityNormsComplex(mat) {
  return mat.map((row) => {
    let maxVal = 0
    for (let c = 0; c < row.length; c += 1) {
      const m = cAbs(row[c])
      if (m > maxVal) maxVal = m
    }
    return maxVal
  })
}

/**
 * Runs complex Gauss-Jordan RREF with partial pivoting on (B - λI).
 * Supports custom zero threshold so near-singular residual pivots from finite
 * eigenvalue accuracy can be cleanly distinguished from genuine rank.
 */
function runComplexRREF(initialMat, thresholdFactor = 64) {
  const n = initialMat.length
  const work = cloneComplexMatrix(initialMat)
  const initialRowScales = computeRowInfinityNormsComplex(work)
  const matScale = Math.max(1e-30, ...initialRowScales)
  const rowScales = [...initialRowScales]

  const operations = []
  const pivotPositions = []
  let numericalFailure = false
  let minPivotAbs = Infinity
  let hasToleranceZeroing = false
  let pivotRow = 0

  for (let col = 0; col < n && pivotRow < n; col += 1) {
    let bestRow = pivotRow
    let bestAbs = cAbs(work[pivotRow][col])

    for (let r = pivotRow + 1; r < n; r += 1) {
      const cand = cAbs(work[r][col])
      if (cand > bestAbs) {
        bestAbs = cand
        bestRow = r
      }
    }

    if (bestAbs === 0) continue

    const effectiveScale = Math.max(rowScales[bestRow], matScale * 1e-4)
    const zeroCutoff = effectiveScale * Number.EPSILON * n * thresholdFactor

    if (bestAbs <= zeroCutoff) {
      hasToleranceZeroing = true
      const before = cloneComplexMatrix(work)
      for (let r = pivotRow; r < n; r += 1) {
        work[r][col] = complex(0, 0)
      }
      operations.push({
        type: 'tolerance-zero',
        col,
        pivotRow: null,
        beforeMatrix: before,
        afterMatrix: cloneComplexMatrix(work),
      })
      continue
    }

    if (bestAbs < minPivotAbs) {
      minPivotAbs = bestAbs
    }

    if (bestRow !== pivotRow) {
      const before = cloneComplexMatrix(work)
      const tmp = work[pivotRow]
      work[pivotRow] = work[bestRow]
      work[bestRow] = tmp

      const tmpS = rowScales[pivotRow]
      rowScales[pivotRow] = rowScales[bestRow]
      rowScales[bestRow] = tmpS

      operations.push({
        type: 'swap',
        rowA: pivotRow,
        rowB: bestRow,
        col,
        beforeMatrix: before,
        afterMatrix: cloneComplexMatrix(work),
      })
    }

    const pivotVal = work[pivotRow][col]
    pivotPositions.push({ row: pivotRow, col, magnitude: cAbs(pivotVal) })

    // Scale pivot row so pivot becomes 1 + 0i
    if (pivotVal.re !== 1 || pivotVal.im !== 0) {
      const before = cloneComplexMatrix(work)
      for (let c = 0; c < n; c += 1) {
        if (c === col) {
          work[pivotRow][c] = complex(1, 0)
        } else {
          const q = cDiv(work[pivotRow][c], pivotVal)
          if (!isFiniteComplex(q)) {
            numericalFailure = true
            break
          }
          work[pivotRow][c] = q
        }
      }
      if (numericalFailure) break
      operations.push({
        type: 'scale',
        targetRow: pivotRow,
        divisor: pivotVal,
        col,
        beforeMatrix: before,
        afterMatrix: cloneComplexMatrix(work),
      })
    }

    // Eliminate column entries both below AND above pivot (direct Gauss-Jordan RREF)
    for (let r = 0; r < n; r += 1) {
      if (r === pivotRow) continue
      const entry = work[r][col]
      if (entry.re === 0 && entry.im === 0) continue

      const rowScaleR = Math.max(rowScales[r], matScale * 1e-4)
      if (cAbs(entry) <= rowScaleR * Number.EPSILON * n * thresholdFactor) {
        work[r][col] = complex(0, 0)
        hasToleranceZeroing = true
        continue
      }

      const before = cloneComplexMatrix(work)
      const factor = entry
      work[r][col] = complex(0, 0)

      for (let c = col + 1; c < n; c += 1) {
        const prod = cMul(factor, work[pivotRow][c])
        const diff = cSub(work[r][c], prod)
        if (!isFiniteComplex(diff)) {
          numericalFailure = true
          break
        }
        const entryCutoff = rowScaleR * Number.EPSILON * n * thresholdFactor
        if (cAbs(diff) <= entryCutoff) {
          work[r][c] = complex(0, 0)
          hasToleranceZeroing = true
        } else {
          work[r][c] = diff
        }
      }

      if (numericalFailure) break
      operations.push({
        type: 'replace',
        targetRow: r,
        sourceRow: pivotRow,
        factor,
        col,
        beforeMatrix: before,
        afterMatrix: cloneComplexMatrix(work),
      })
    }

    if (numericalFailure) break
    pivotRow += 1
  }

  return {
    rrefMatrix: work,
    pivotPositions,
    operations,
    numericalFailure,
    minPivotAbs,
    matScale,
    hasToleranceZeroing,
  }
}

/**
 * Deterministic unit normalization & leading positive real phase convention.
 * Cleans tiny floating-point imaginary artifacts when eigenvalue is strictly real.
 */
function normalizeEigenvectorDeterministically(rawVec, isRealEigenvalue) {
  const cleaned = rawVec.map((entry) =>
    isRealEigenvalue && Math.abs(entry.im) <= 1e-13
      ? complex(entry.re, 0)
      : complex(entry.re, entry.im)
  )

  const norm = cVecNorm(cleaned)
  if (!Number.isFinite(norm) || norm === 0) return null

  const unit = cleaned.map((z) => complex(z.re / norm, z.im / norm))

  // Choose first significant component (or max-magnitude component) for phase lock
  let anchorIdx = unit.findIndex((z) => cAbs(z) > 1e-8)
  if (anchorIdx === -1) {
    let bestMag = 0
    for (let i = 0; i < unit.length; i += 1) {
      const m = cAbs(unit[i])
      if (m > bestMag) {
        bestMag = m
        anchorIdx = i
      }
    }
  }

  const anchor = unit[anchorIdx]
  const anchorMag = cAbs(anchor)
  if (anchorMag === 0) return unit

  // Multiply entire vector by conj(anchor) / |anchor| so anchor is strictly real > 0
  const phaseRotator = cScale(cConj(anchor), 1 / anchorMag)
  return unit.map((z) => {
    const rotated = cMul(z, phaseRotator)
    if (isRealEigenvalue || Math.abs(rotated.im) <= 1e-14) {
      return complex(rotated.re, 0)
    }
    return complex(rotated.re, rotated.im)
  })
}

function extractNullspaceBasis(rrefMatrix, pivotPositions, isRealEigenvalue) {
  const n = rrefMatrix.length
  const pivotCols = pivotPositions.map((p) => p.col)
  const pivotColSet = new Set(pivotCols)
  const freeCols = []

  for (let c = 0; c < n; c += 1) {
    if (!pivotColSet.has(c)) {
      freeCols.push(c)
    }
  }

  const basis = []
  for (const freeCol of freeCols) {
    const rawVec = Array.from({ length: n }, () => complex(0, 0))
    rawVec[freeCol] = complex(1, 0)

    for (const pPos of pivotPositions) {
      const coeff = rrefMatrix[pPos.row][freeCol]
      rawVec[pPos.col] = complex(-coeff.re, -coeff.im)
    }

    const normalized = normalizeEigenvectorDeterministically(
      rawVec,
      isRealEigenvalue
    )
    if (normalized) {
      basis.push(normalized)
    }
  }

  return { basis, pivotCols, freeCols }
}

/**
 * Solves eigenspaces (A - λI)v = 0 for all eigenvalues produced by `computeEigenvalues`,
 * validates eigenpairs with Av - λv relative residuals, and computes multiplicities.
 */
export function computeEigenDecomposition(matrix) {
  const eigenResult = computeEigenvalues(matrix)

  if (!eigenResult.isSupported || eigenResult.status !== 'ok') {
    return {
      ...eigenResult,
      eigenspaces: [],
      totalGeometricMultiplicity: 0,
      isDiagonalizable: false,
      isDefective: false,
      maxResidual: null,
    }
  }

  const { originalMatrix, scaledMatrix, eigenvalues, dimension } = eigenResult
  let overallReliability = eigenResult.reliabilityStatus
  const combinedNotes = [...eigenResult.reliabilityNotes]
  let anyNumericalFailure = false

  const eigenspaces = eigenvalues.map((eig) => {
    const shiftedScaled = buildShiftedMatrixComplex(scaledMatrix, eig.scaledValue)
    const shiftedUnscaled = buildShiftedMatrixComplex(originalMatrix, eig.value)

    let rrefOut = runComplexRREF(shiftedScaled, 64)
    let recoveredViaRelaxedThreshold = false

    // If finite root accuracy left a tiny non-zero residual pivot on a true singular
    // matrix (B - λI), relax threshold carefully only within singular perturbation bound.
    if (
      !rrefOut.numericalFailure &&
      rrefOut.pivotPositions.length === dimension
    ) {
      if (rrefOut.minPivotAbs <= 1e-6 * rrefOut.matScale) {
        const relaxedFactor = Math.ceil(
          (rrefOut.minPivotAbs * 1.05) /
            (Math.max(1e-30, rrefOut.matScale) * Number.EPSILON * dimension)
        )
        const relaxedOut = runComplexRREF(shiftedScaled, Math.max(64, relaxedFactor))
        if (
          !relaxedOut.numericalFailure &&
          relaxedOut.pivotPositions.length < dimension
        ) {
          rrefOut = relaxedOut
          recoveredViaRelaxedThreshold = true
        }
      }
    }

    if (
      rrefOut.numericalFailure ||
      rrefOut.pivotPositions.length === dimension
    ) {
      anyNumericalFailure = true
      overallReliability = 'numerical-failure'
      combinedNotes.push(
        `Nullspace reduction for eigenvalue λ_${eig.index + 1} could not isolate a reliable singular direction; eigenvectors were omitted rather than fabricated.`
      )
      return {
        eigenvalueIndex: eig.index,
        eigenvalue: eig.value,
        scaledEigenvalue: eig.scaledValue,
        isReal: eig.isReal,
        algebraicMultiplicity: eig.algebraicMultiplicity,
        geometricMultiplicity: 0,
        eigenspaceDimension: 0,
        isDefective: true,
        shiftedMatrix: shiftedUnscaled,
        rrefMatrix: rrefOut.rrefMatrix,
        operations: rrefOut.operations,
        pivotColumns: rrefOut.pivotPositions.map((p) => p.col),
        freeColumns: [],
        vectors: [],
        maxRelResidual: Infinity,
        spaceStatus: 'numerical-failure',
      }
    }

    const { basis, pivotCols, freeCols } = extractNullspaceBasis(
      rrefOut.rrefMatrix,
      rrefOut.pivotPositions,
      eig.isReal
    )

    const validatedVectors = basis.map((vec) => {
      const residualScaled = computeEigenResidual(
        scaledMatrix,
        eig.scaledValue,
        vec
      )
      const residualUnscaled = computeEigenResidual(originalMatrix, eig.value, vec)
      // Prefer scaled residual when raw matrix underflows/overflows, keep finite max
      const relResidual = Number.isFinite(residualUnscaled.relResidual)
        ? Math.max(residualUnscaled.relResidual, residualScaled.relResidual)
        : residualScaled.relResidual

      return {
        vector: vec,
        absResidual: residualUnscaled.absResidual,
        relResidual: normalizeSignedZero(relResidual),
      }
    })

    const maxRelResidual = validatedVectors.reduce(
      (acc, v) => Math.max(acc, v.relResidual),
      0
    )

    let spaceStatus = 'reliable'
    if (maxRelResidual > 1e-4) {
      spaceStatus = 'numerical-failure'
      anyNumericalFailure = true
      overallReliability = 'numerical-failure'
      combinedNotes.push(
        `Residual check ||Av − λv|| for λ_${eig.index + 1} exceeded acceptable precision (${maxRelResidual.toExponential(2)}).`
      )
    } else if (
      maxRelResidual > 1e-8 ||
      (recoveredViaRelaxedThreshold && rrefOut.minPivotAbs > 1e-10 * rrefOut.matScale)
    ) {
      spaceStatus = 'uncertain'
      if (overallReliability === 'reliable') {
        overallReliability = 'uncertain'
      }
      combinedNotes.push(
        `Eigenspace for λ_${eig.index + 1} shows elevated numerical sensitivity (relative residual ${maxRelResidual.toExponential(2)}).`
      )
    }

    const geometricMultiplicity = validatedVectors.length

    return {
      eigenvalueIndex: eig.index,
      eigenvalue: eig.value,
      scaledEigenvalue: eig.scaledValue,
      isReal: eig.isReal,
      algebraicMultiplicity: eig.algebraicMultiplicity,
      geometricMultiplicity,
      eigenspaceDimension: geometricMultiplicity,
      isDefective: geometricMultiplicity < eig.algebraicMultiplicity,
      shiftedMatrix: shiftedUnscaled,
      rrefMatrix: rrefOut.rrefMatrix,
      operations: rrefOut.operations,
      pivotColumns: pivotCols,
      freeColumns: freeCols,
      vectors: validatedVectors,
      maxRelResidual,
      spaceStatus,
    }
  })

  const totalGeometricMultiplicity = eigenspaces.reduce(
    (sum, sp) => sum + sp.geometricMultiplicity,
    0
  )
  const isDiagonalizable =
    !anyNumericalFailure && totalGeometricMultiplicity === dimension
  const isDefective =
    !anyNumericalFailure && eigenspaces.some((sp) => sp.isDefective)
  const maxResidual = eigenspaces.reduce(
    (acc, sp) => (Number.isFinite(sp.maxRelResidual) ? Math.max(acc, sp.maxRelResidual) : acc),
    0
  )

  return {
    ...eigenResult,
    eigenspaces,
    totalGeometricMultiplicity,
    isDiagonalizable,
    isDefective,
    maxResidual,
    reliabilityStatus: overallReliability,
    reliabilityNotes: [...new Set(combinedNotes)],
    numericalFailure: anyNumericalFailure || eigenResult.numericalFailure,
  }
}

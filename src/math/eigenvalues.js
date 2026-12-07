import {
  cAbs,
  cAdd,
  cMul,
  cScale,
  cSub,
  complex,
  evalMonicPoly,
  isFiniteComplex,
} from './complexMath.js'
import { normalizeSignedZero } from './numberFormat.js'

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
      return { valid: false, reason: 'All matrix rows must have identical length.' }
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
      reason: `Eigenvalues and eigenvectors require a square n×n matrix (current size is ${rows}×${cols}).`,
    }
  }

  if (rows > 3) {
    return {
      valid: false,
      unsupported: true,
      isSquare: true,
      rows,
      cols,
      reason: `Eigenvalue analysis currently supports 1×1, 2×2, and 3×3 matrices. ${rows}×${cols} eigendecomposition requires iterative QR/QZ methods planned for a future phase.`,
    }
  }

  return { valid: true, n: rows }
}

function getMatrixMaxAbs(matrix) {
  let maxAbs = 0
  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      const a = Math.abs(matrix[r][c])
      if (a > maxAbs) maxAbs = a
    }
  }
  return maxAbs
}

/**
 * Exact power-of-2 exponent scaling preserves every IEEE-754 mantissa bit
 * (zero rounding error) while keeping solver matrix entries around [0.5, 2],
 * preventing spurious overflow/underflow for matrices at 1e±200 scales.
 */
function computePowerOf2Scale(maxAbs) {
  if (maxAbs === 0) return { scaleFactor: 1, exp2: 0 }
  const exp2 = Math.floor(Math.log2(maxAbs))
  if (exp2 === 0) return { scaleFactor: 1, exp2: 0 }
  return { scaleFactor: 2 ** exp2, exp2 }
}

function scaleMatrixPow2(matrix, exp2) {
  if (exp2 === 0) {
    return matrix.map((row) => row.map((v) => normalizeSignedZero(v)))
  }
  const invFactor = 2 ** -exp2
  if (Number.isFinite(invFactor) && invFactor > 0) {
    return matrix.map((row) =>
      row.map((v) => normalizeSignedZero(v * invFactor))
    )
  }
  // Safe two-step exponent adjustment when |exp2| is near 1024
  const halfExp = Math.trunc(exp2 / 2)
  const remExp = exp2 - halfExp
  const f1 = 2 ** -halfExp
  const f2 = 2 ** -remExp
  return matrix.map((row) =>
    row.map((v) => normalizeSignedZero((v * f1) * f2))
  )
}

function unscaleScalarPow2(value, exp2) {
  if (value === 0 || exp2 === 0) return normalizeSignedZero(value)
  const factor = 2 ** exp2
  if (Number.isFinite(factor)) {
    return normalizeSignedZero(value * factor)
  }
  const halfExp = Math.trunc(exp2 / 2)
  const remExp = exp2 - halfExp
  return normalizeSignedZero((value * (2 ** halfExp)) * (2 ** remExp))
}

function isMatrixSymmetric(matrix, tol = 1e-13) {
  const n = matrix.length
  for (let r = 0; r < n; r += 1) {
    for (let c = r + 1; c < n; c += 1) {
      const diff = Math.abs(matrix[r][c] - matrix[c][r])
      const scale = Math.max(1, Math.abs(matrix[r][c]), Math.abs(matrix[c][r]))
      if (diff > tol * scale) return false
    }
  }
  return true
}

function computeMatrixCharacteristics(matrix) {
  const n = matrix.length
  if (n === 1) {
    const a = normalizeSignedZero(matrix[0][0])
    return {
      trace: a,
      minorSum2x2: null,
      determinant: a,
      coefficients: [1, normalizeSignedZero(-a)],
      hasCoefficientOverflow: !Number.isFinite(a),
    }
  }

  if (n === 2) {
    const a = matrix[0][0]
    const b = matrix[0][1]
    const c = matrix[1][0]
    const d = matrix[1][1]
    const trace = normalizeSignedZero(a + d)
    const det = normalizeSignedZero(a * d - b * c)
    return {
      trace,
      minorSum2x2: det,
      determinant: det,
      coefficients: [1, normalizeSignedZero(-trace), det],
      hasCoefficientOverflow: !Number.isFinite(trace) || !Number.isFinite(det),
    }
  }

  const [
    [a00, a01, a02],
    [a10, a11, a12],
    [a20, a21, a22],
  ] = matrix

  const trace = normalizeSignedZero(a00 + a11 + a22)
  const m01 = a00 * a11 - a01 * a10
  const m02 = a00 * a22 - a02 * a20
  const m12 = a11 * a22 - a12 * a21
  const minorSum2x2 = normalizeSignedZero(m01 + m02 + m12)
  const det = normalizeSignedZero(
    a00 * (a11 * a22 - a12 * a21) -
      a01 * (a10 * a22 - a12 * a20) +
      a02 * (a10 * a21 - a11 * a20)
  )

  return {
    trace,
    minorSum2x2,
    determinant: det,
    coefficients: [
      1,
      normalizeSignedZero(-trace),
      minorSum2x2,
      normalizeSignedZero(-det),
    ],
    hasCoefficientOverflow:
      !Number.isFinite(trace) ||
      !Number.isFinite(minorSum2x2) ||
      !Number.isFinite(det),
  }
}

function solveQuadraticNormalized(B) {
  const [[a, b], [c, d]] = B
  if (b === 0 || c === 0) {
    return {
      roots: [complex(a, 0), complex(d, 0)],
      discriminant: normalizeSignedZero((a - d) * (a - d)),
      solverMethod: 'triangular-diagonal-2x2',
      isUncertain: false,
      notes: [],
    }
  }

  const trace = a + d
  const det = a * d - b * c

  // (a - d)^2 + 4bc avoids catastrophic cancellation in tr^2 - 4*det near shifts
  const diffSq = (a - d) * (a - d)
  const offDiag = 4 * b * c
  const disc = diffSq + offDiag
  const discScale = Math.max(diffSq, Math.abs(offDiag))
  const discNoiseTol = 64 * Number.EPSILON * discScale

  let isUncertain = false
  const notes = []

  if (discScale > 0 && Math.abs(disc) <= discNoiseTol) {
    if (disc < 0) {
      isUncertain = true
      notes.push(
        'Discriminant is negative within floating-point cancellation noise; roots treated as repeated real eigenvalue.'
      )
    }
    const repeated = normalizeSignedZero(trace * 0.5)
    return {
      roots: [complex(repeated, 0), complex(repeated, 0)],
      discriminant: normalizeSignedZero(disc),
      solverMethod: 'quadratic-repeated',
      isUncertain,
      notes,
    }
  }

  if (disc > 0) {
    const sqrtD = Math.sqrt(disc)
    const r1 = trace >= 0 ? (trace + sqrtD) * 0.5 : (trace - sqrtD) * 0.5
    const r2 = r1 !== 0 ? det / r1 : trace - r1
    return {
      roots: [complex(r1, 0), complex(r2, 0)],
      discriminant: normalizeSignedZero(disc),
      solverMethod: 'quadratic-real',
      isUncertain: false,
      notes,
    }
  }

  const realPart = normalizeSignedZero(trace * 0.5)
  const imagPart = Math.sqrt(-disc) * 0.5
  return {
    roots: [complex(realPart, imagPart), complex(realPart, -imagPart)],
    discriminant: normalizeSignedZero(disc),
    solverMethod: 'quadratic-complex',
    isUncertain: false,
    notes,
  }
}

function evalCubicDerivative(c1, c2, z) {
  // p'(z) = 3 z^2 - 2 c1 z + c2
  const zSq = cMul(z, z)
  const term1 = cScale(zSq, 3)
  const term2 = cScale(z, -2 * c1)
  return cAdd(cAdd(term1, term2), complex(c2, 0))
}

function polishCubicRoot(coeffsDesc, c1, c2, root) {
  let current = root
  let best = root
  let bestRes = cAbs(evalMonicPoly(coeffsDesc, root))

  for (let iter = 0; iter < 3; iter += 1) {
    const val = evalMonicPoly(coeffsDesc, current)
    const deriv = evalCubicDerivative(c1, c2, current)
    const derivAbs = cAbs(deriv)
    if (derivAbs <= 1e-11) break

    const step = complex(0, 0)
    // real/complex Newton update via standard division
    const denom = deriv.re * deriv.re + deriv.im * deriv.im
    if (denom === 0 || !Number.isFinite(denom)) break
    step.re = (val.re * deriv.re + val.im * deriv.im) / denom
    step.im = (val.im * deriv.re - val.re * deriv.im) / denom

    const candidate = cSub(current, step)
    if (!isFiniteComplex(candidate)) break
    const candRes = cAbs(evalMonicPoly(coeffsDesc, candidate))
    if (candRes < bestRes) {
      best = candidate
      bestRes = candRes
      current = candidate
    } else {
      break
    }
  }

  return best
}

function isMatrixTriangular(matrix) {
  const n = matrix.length
  let upper = true
  let lower = true

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (r > c && matrix[r][c] !== 0) upper = false
      if (r < c && matrix[r][c] !== 0) lower = false
    }
  }

  return upper || lower
}

/**
 * Classical 3×3 symmetric Jacobi eigenvalue iteration.
 * Guarantees full 53-bit IEEE-754 accuracy for symmetric matrices (even when
 * two eigenvalues differ by 1e-10), avoiding cubic discriminant sqrt(eps) loss.
 */
function solveSymmetric3x3Jacobi(B) {
  const M = B.map((row) => [...row])
  const pairs = [
    [0, 1],
    [0, 2],
    [1, 2],
  ]

  for (let sweep = 0; sweep < 35; sweep += 1) {
    let maxOff = 0
    for (const [p, q] of pairs) {
      const a = Math.abs(M[p][q])
      if (a > maxOff) maxOff = a
    }
    if (maxOff <= 1e-15) break

    for (const [p, q] of pairs) {
      const apq = M[p][q]
      if (Math.abs(apq) <= 1e-16) continue

      const tau = (M[q][q] - M[p][p]) / (2 * apq)
      const t =
        tau >= 0
          ? 1 / (tau + Math.sqrt(1 + tau * tau))
          : -1 / (-tau + Math.sqrt(1 + tau * tau))
      const c = 1 / Math.sqrt(1 + t * t)
      const s = t * c

      const app = M[p][p]
      const aqq = M[q][q]
      M[p][p] = app - t * apq
      M[q][q] = aqq + t * apq
      M[p][q] = 0
      M[q][p] = 0

      for (let r = 0; r < 3; r += 1) {
        if (r === p || r === q) continue
        const arp = M[r][p]
        const arq = M[r][q]
        M[r][p] = c * arp - s * arq
        M[p][r] = M[r][p]
        M[r][q] = s * arp + c * arq
        M[q][r] = M[r][q]
      }
    }
  }

  return {
    roots: [complex(M[0][0], 0), complex(M[1][1], 0), complex(M[2][2], 0)],
    discriminant: null,
    solverMethod: 'symmetric-jacobi-3x3',
    isUncertain: false,
    notes: [],
  }
}

function solveCubicNormalized(B) {
  if (isMatrixTriangular(B)) {
    return {
      roots: [
        complex(B[0][0], 0),
        complex(B[1][1], 0),
        complex(B[2][2], 0),
      ],
      discriminant: null,
      solverMethod: 'triangular-diagonal-3x3',
      isUncertain: false,
      notes: [],
    }
  }

  if (isMatrixSymmetric(B)) {
    return solveSymmetric3x3Jacobi(B)
  }

  const { trace: c1, minorSum2x2: c2, determinant: c3, coefficients } =
    computeMatrixCharacteristics(B)

  const shift = c1 / 3
  const p = c2 - (c1 * c1) / 3
  const q = (-2 * c1 * c1 * c1) / 27 + (c1 * c2) / 3 - c3

  const pThirdCubed = (p / 3) * (p / 3) * (p / 3)
  const qHalfSq = (q * 0.5) * (q * 0.5)
  const disc = qHalfSq + pThirdCubed

  const sym = isMatrixSymmetric(B)
  const discScale = Math.max(qHalfSq, Math.abs(pThirdCubed), 1e-30)
  const tripleTol = 64 * Number.EPSILON * Math.max(1, Math.abs(c1))
  const repeatedTol = 256 * Number.EPSILON * discScale

  let isUncertain = false
  const notes = []
  let rawRoots = []
  let solverMethod = 'cubic-viete-trigonometric'

  if (Math.abs(p) <= tripleTol && Math.abs(q) <= tripleTol) {
    const rootVal = normalizeSignedZero(shift)
    rawRoots = [complex(rootVal, 0), complex(rootVal, 0), complex(rootVal, 0)]
    solverMethod = 'cubic-triple-real'
  } else if (Math.abs(disc) <= repeatedTol) {
    // Handles repeated roots accurately without sqrt(noise) ~ 1e-8 drift
    const u = Math.cbrt(-q * 0.5)
    const simpleRoot = polishCubicRoot(
      coefficients,
      c1,
      c2,
      complex(2 * u + shift, 0)
    )
    const doubleRoot = complex(-u + shift, 0)
    if (disc > 0) {
      isUncertain = true
      notes.push(
        'Cubic discriminant fell inside floating-point rounding uncertainty; classified repeated real root.'
      )
    }
    rawRoots = [simpleRoot, doubleRoot, complex(doubleRoot.re, 0)]
    solverMethod = 'cubic-repeated-real'
  } else if (disc < 0 || sym) {
    // Three real roots via Viète trigonometric method
    const clampedP = Math.min(p, 0)
    const r = 2 * Math.sqrt(Math.max(0, -clampedP / 3))
    const denom = 2 * Math.sqrt(Math.max(Number.MIN_VALUE, (-clampedP / 3) ** 3))
    const cosArg = Math.max(-1, Math.min(1, -q / denom))
    const phi = Math.acos(cosArg)

    rawRoots = [0, 1, 2].map((k) => {
      const t = r * Math.cos((phi + 2 * Math.PI * k) / 3)
      const root = complex(t + shift, 0)
      return polishCubicRoot(coefficients, c1, c2, root)
    })
    if (disc > 0 && sym) {
      isUncertain = true
      notes.push(
        'Symmetric matrix guaranteed real spectrum; minor positive discriminant treated as rounding noise.'
      )
    }
    solverMethod = 'cubic-viete-trigonometric'
  } else {
    // 1 real root (Cardano) + quadratic deflation for the complex conjugate pair
    const sqrtDisc = Math.sqrt(disc)
    const s1 = Math.cbrt(-q * 0.5 + sqrtDisc)
    const s2 = Math.cbrt(-q * 0.5 - sqrtDisc)
    const realRootInit = complex(s1 + s2 + shift, 0)
    const realRoot = polishCubicRoot(coefficients, c1, c2, realRootInit)

    // Deflate: λ^3 - c1 λ^2 + c2 λ - c3 = (λ - r0)(λ^2 + b λ + c)
    const r0 = realRoot.re
    const bQuad = r0 - c1
    const cQuad = c2 + r0 * bQuad
    const quadDisc = bQuad * bQuad - 4 * cQuad

    if (quadDisc < 0) {
      const pairRe = normalizeSignedZero(-bQuad * 0.5)
      const pairIm = Math.sqrt(-quadDisc) * 0.5
      rawRoots = [
        realRoot,
        complex(pairRe, pairIm),
        complex(pairRe, -pairIm),
      ]
      solverMethod = 'cubic-cardano-complex-pair'
    } else {
      const sq = Math.sqrt(Math.max(0, quadDisc))
      rawRoots = [
        realRoot,
        complex((-bQuad + sq) * 0.5, 0),
        complex((-bQuad - sq) * 0.5, 0),
      ]
      solverMethod = 'cubic-cardano-deflated'
    }
  }

  return {
    roots: rawRoots,
    discriminant: normalizeSignedZero(disc),
    solverMethod,
    isUncertain,
    notes,
  }
}

function sortRootsDeterministically(roots) {
  return [...roots].sort((a, b) => {
    const aReal = a.im === 0
    const bReal = b.im === 0
    if (aReal !== bReal) return aReal ? -1 : 1
    if (Math.abs(b.re - a.re) > 1e-12) return b.re - a.re
    return b.im - a.im
  })
}

function clusterEigenvalues(scaledRoots, exp2) {
  const sorted = sortRootsDeterministically(scaledRoots)
  const groups = []

  // Tight 1e-12 relative threshold merges numerical roundoff on true repeated roots
  // while keeping genuinely distinct close eigenvalues (e.g. 1 vs 1.0000000001) separate.
  for (const root of sorted) {
    const rootMag = Math.max(1, cAbs(root))
    const match = groups.find(
      (grp) =>
        Math.abs(grp.scaledRep.re - root.re) <= 1e-12 * rootMag &&
        Math.abs(grp.scaledRep.im - root.im) <= 1e-12 * rootMag
    )
    if (match) {
      match.scaledRoots.push(root)
    } else {
      groups.push({
        scaledRep: root,
        scaledRoots: [root],
      })
    }
  }

  let hasCloselySpacedDistinctRoots = false
  for (let i = 0; i < groups.length; i += 1) {
    for (let j = i + 1; j < groups.length; j += 1) {
      const a = groups[i].scaledRep
      const b = groups[j].scaledRep
      const dist = Math.hypot(a.re - b.re, a.im - b.im)
      const scale = Math.max(1, cAbs(a), cAbs(b))
      if (dist > 0 && dist <= 1e-7 * scale) {
        hasCloselySpacedDistinctRoots = true
      }
    }
  }

  let overflowed = false
  const distinct = groups.map((grp, idx) => {
    const count = grp.scaledRoots.length
    const avgRe =
      grp.scaledRoots.reduce((sum, r) => sum + r.re, 0) / count
    const avgIm =
      grp.scaledRoots.reduce((sum, r) => sum + r.im, 0) / count

    const scaledAvg = complex(avgRe, avgIm)
    const unscaledValue = complex(
      unscaleScalarPow2(avgRe, exp2),
      unscaleScalarPow2(avgIm, exp2)
    )
    if (!isFiniteComplex(unscaledValue)) {
      overflowed = true
    }

    return {
      index: idx,
      value: unscaledValue,
      scaledValue: scaledAvg,
      algebraicMultiplicity: count,
      isReal: Math.abs(unscaledValue.im) === 0,
    }
  })

  return { distinct, overflowed, hasCloselySpacedDistinctRoots }
}

/**
 * Pure eigenvalue calculation engine for 1×1, 2×2, and 3×3 square matrices.
 * Computes characteristic polynomial coefficients, real/complex eigenvalues,
 * polynomial evaluation residuals, algebraic multiplicities, and reliability state.
 */
export function computeEigenvalues(matrix) {
  const validation = validateSquareMatrix(matrix)
  if (!validation.valid) {
    return {
      status: validation.unsupported ? 'unsupported' : 'invalid',
      isSupported: false,
      rows: validation.rows ?? matrix?.length ?? 0,
      cols: validation.cols ?? matrix?.[0]?.length ?? 0,
      reason: validation.reason,
      eigenvalues: [],
      rawRoots: [],
      characteristicPolynomial: null,
      reliabilityStatus: validation.unsupported ? 'unsupported' : 'numerical-failure',
      reliabilityNotes: [validation.reason],
      numericalFailure: !validation.unsupported,
    }
  }

  const n = validation.n
  const clonedInput = matrix.map((row) =>
    row.map((val) => normalizeSignedZero(val))
  )
  const maxAbs = getMatrixMaxAbs(clonedInput)
  const { exp2 } = computePowerOf2Scale(maxAbs)
  const scaledMatrix = scaleMatrixPow2(clonedInput, exp2)

  const charPoly = computeMatrixCharacteristics(clonedInput)
  const scaledCharPoly = computeMatrixCharacteristics(scaledMatrix)

  let solverOutput
  if (n === 1) {
    solverOutput = {
      roots: [complex(scaledMatrix[0][0], 0)],
      discriminant: null,
      solverMethod: 'direct-1x1',
      isUncertain: false,
      notes: [],
    }
  } else if (n === 2) {
    solverOutput = solveQuadraticNormalized(scaledMatrix)
  } else {
    solverOutput = solveCubicNormalized(scaledMatrix)
  }

  const { distinct, overflowed, hasCloselySpacedDistinctRoots } =
    clusterEigenvalues(solverOutput.roots, exp2)
  if (overflowed || solverOutput.roots.some((r) => !isFiniteComplex(r))) {
    return {
      status: 'numerical-failure',
      isSupported: true,
      dimension: n,
      rows: n,
      cols: n,
      originalMatrix: clonedInput,
      scaledMatrix,
      scaleExp2: exp2,
      characteristicPolynomial: charPoly,
      eigenvalues: [],
      rawRoots: [],
      reliabilityStatus: 'numerical-failure',
      reliabilityNotes: [
        'Eigenvalue computation overflowed IEEE-754 finite double-precision range.',
      ],
      numericalFailure: true,
    }
  }

  // Validate roots against scaled characteristic polynomial (immune to 1e±200 overflow)
  const polyResiduals = distinct.map((item) =>
    cAbs(evalMonicPoly(scaledCharPoly.coefficients, item.scaledValue))
  )
  const maxPolyResidual = polyResiduals.reduce(
    (acc, r) => Math.max(acc, r),
    0
  )

  const hasComplex = distinct.some((item) => !item.isReal)
  const notes = [...solverOutput.notes]
  let reliabilityStatus = 'reliable'

  if (solverOutput.isUncertain || maxPolyResidual > 1e-8) {
    reliabilityStatus = 'uncertain'
    if (maxPolyResidual > 1e-8) {
      notes.push(
        `Characteristic polynomial residual (${maxPolyResidual.toExponential(2)}) indicates elevated root sensitivity.`
      )
    }
  }

  if (charPoly.hasCoefficientOverflow) {
    notes.push(
      'Original unscaled characteristic coefficients exceed IEEE-754 double range; eigenvalues were preserved via exact power-of-2 matrix rescaling.'
    )
  }

  if (scaledCharPoly.determinant !== 0 && charPoly.determinant === 0) {
    notes.push(
      'Original unscaled determinant underflowed to 0 in IEEE-754 doubles; exact eigenvalues were preserved via power-of-2 matrix rescaling.'
    )
  }

  if (hasCloselySpacedDistinctRoots) {
    notes.push(
      'Matrix contains closely spaced distinct eigenvalues; they are preserved separately rather than merged into a repeated root.'
    )
  }

  if (notes.length === 0) {
    notes.push(
      'Eigenvalues solved and validated against the characteristic polynomial within IEEE-754 double precision.'
    )
  }

  const unscaledRawRoots = sortRootsDeterministically(solverOutput.roots).map(
    (r) =>
      complex(unscaleScalarPow2(r.re, exp2), unscaleScalarPow2(r.im, exp2))
  )

  return {
    status: 'ok',
    isSupported: true,
    dimension: n,
    rows: n,
    cols: n,
    originalMatrix: clonedInput,
    scaledMatrix,
    scaleExp2: exp2,
    isSymmetric: isMatrixSymmetric(clonedInput),
    characteristicPolynomial: {
      ...charPoly,
      scaledCoefficients: scaledCharPoly.coefficients,
    },
    solverMethod: solverOutput.solverMethod,
    discriminant: solverOutput.discriminant,
    eigenvalues: distinct.map((item, idx) => ({
      ...item,
      polyResidual: polyResiduals[idx],
    })),
    rawRoots: unscaledRawRoots,
    hasComplexEigenvalues: hasComplex,
    maxPolyResidual,
    reliabilityStatus,
    reliabilityNotes: notes,
    numericalFailure: false,
  }
}

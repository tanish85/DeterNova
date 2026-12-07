import { normalizeSignedZero } from './numberFormat.js'

/**
 * Pure IEEE-754 complex arithmetic helpers used by eigenvalue, eigenvector,
 * and eigenspace calculations. Zero React or DOM dependencies.
 */

export function complex(re, im = 0) {
  return {
    re: normalizeSignedZero(re),
    im: normalizeSignedZero(im),
  }
}

export function isFiniteComplex(z) {
  return (
    Boolean(z) &&
    typeof z.re === 'number' &&
    typeof z.im === 'number' &&
    Number.isFinite(z.re) &&
    Number.isFinite(z.im)
  )
}

export function cAdd(a, b) {
  return complex(a.re + b.re, a.im + b.im)
}

export function cSub(a, b) {
  return complex(a.re - b.re, a.im - b.im)
}

export function cNeg(a) {
  return complex(-a.re, -a.im)
}

export function cConj(a) {
  return complex(a.re, -a.im)
}

export function cScale(a, scalar) {
  return complex(a.re * scalar, a.im * scalar)
}

export function cMul(a, b) {
  if (a.im === 0 && b.im === 0) {
    return complex(a.re * b.re, 0)
  }
  return complex(
    a.re * b.re - a.im * b.im,
    a.re * b.im + a.im * b.re
  )
}

/**
 * Overflow-safe complex division (Smith's formula).
 */
export function cDiv(a, b) {
  if (b.im === 0) {
    if (b.re === 0) {
      return { re: NaN, im: NaN }
    }
    return complex(a.re / b.re, a.im / b.re)
  }

  const absBr = Math.abs(b.re)
  const absBi = Math.abs(b.im)

  if (absBr >= absBi) {
    const r = b.im / b.re
    const denom = b.re + b.im * r
    return complex(
      (a.re + a.im * r) / denom,
      (a.im - a.re * r) / denom
    )
  }

  const r = b.re / b.im
  const denom = b.re * r + b.im
  return complex(
    (a.re * r + a.im) / denom,
    (a.im * r - a.re) / denom
  )
}

export function cAbs(z) {
  return Math.hypot(z.re, z.im)
}

export function cSqrt(z) {
  const r = cAbs(z)
  if (r === 0) return complex(0, 0)

  if (z.im === 0) {
    return z.re >= 0
      ? complex(Math.sqrt(z.re), 0)
      : complex(0, Math.sqrt(-z.re))
  }

  const realPart = Math.sqrt(0.5 * (r + Math.abs(z.re)))
  const imagPart = Math.abs(z.im) / (2 * realPart)

  if (z.re >= 0) {
    return complex(realPart, z.im >= 0 ? imagPart : -imagPart)
  }
  return complex(imagPart, z.im >= 0 ? realPart : -realPart)
}

/**
 * Overflow-safe Euclidean norm of a complex vector.
 */
export function cVecNorm(vec) {
  let maxAbs = 0
  for (let i = 0; i < vec.length; i += 1) {
    const mag = cAbs(vec[i])
    if (!Number.isFinite(mag)) return Infinity
    if (mag > maxAbs) maxAbs = mag
  }
  if (maxAbs === 0) return 0

  let sumSq = 0
  for (let i = 0; i < vec.length; i += 1) {
    const scaledRe = vec[i].re / maxAbs
    const scaledIm = vec[i].im / maxAbs
    sumSq += scaledRe * scaledRe + scaledIm * scaledIm
  }
  return maxAbs * Math.sqrt(sumSq)
}

/**
 * Evaluates polynomial sum_{i=0..deg} coeffs[i] * z^(deg - i) via Horner's method.
 */
export function evalMonicPoly(coeffsDesc, z) {
  let acc = complex(coeffsDesc[0], 0)
  for (let i = 1; i < coeffsDesc.length; i += 1) {
    acc = cAdd(cMul(acc, z), complex(coeffsDesc[i], 0))
  }
  return acc
}

/**
 * Computes Av - λv and scale-aware relative residual ||Av - λv|| / (||A||_∞ ||v|| + |λ|||v||).
 */
export function computeEigenResidual(matrix, lambda, vec) {
  const n = matrix.length
  const vNorm = cVecNorm(vec)
  if (!Number.isFinite(vNorm) || vNorm === 0) {
    return { absResidual: Infinity, relResidual: Infinity }
  }

  let matInfNorm = 0
  for (let r = 0; r < n; r += 1) {
    let rowSum = 0
    for (let c = 0; c < n; c += 1) {
      rowSum += Math.abs(matrix[r][c])
    }
    if (rowSum > matInfNorm) matInfNorm = rowSum
  }

  const lambdaAbs = cAbs(lambda)
  const diffVec = []

  for (let r = 0; r < n; r += 1) {
    let sum = complex(0, 0)
    for (let c = 0; c < n; c += 1) {
      sum = cAdd(sum, cScale(vec[c], matrix[r][c]))
    }
    const scaledV = cMul(lambda, vec[r])
    diffVec.push(cSub(sum, scaledV))
  }

  const absResidual = cVecNorm(diffVec)
  const denom = (matInfNorm + lambdaAbs) * vNorm
  const relResidual = denom > 0 ? absResidual / denom : absResidual

  return { absResidual, relResidual }
}

/**
 * Pure presentation-layer numerical formatting helpers.
 * Internal calculations in src/math/* operate on raw IEEE-754 numbers and
 * never mutate or format calculation values.
 */

export function normalizeSignedZero(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return value
  return Object.is(value, -0) || value === 0 ? 0 : value
}

/**
 * Formats a finite real number for display without modifying internal values.
 * Cleans trailing IEEE-754 decimal representation noise for human-readable
 * magnitudes while preserving very small nonzero magnitudes (e.g., 1e-16)
 * in scientific notation.
 */
export function formatMathNumber(value, maxSignificantDigits = 10) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—'
  }

  const cleanZero = normalizeSignedZero(value)
  if (cleanZero === 0) return '0'

  const abs = Math.abs(cleanZero)

  if (abs < 1e-4 || abs >= 1e7) {
    const expStr = cleanZero.toExponential(Math.min(6, maxSignificantDigits - 1))
    return expStr.replace(/(\.\d*?[1-9])0+e/, '$1e').replace(/\.0+e/, 'e')
  }

  const rounded = Number(cleanZero.toPrecision(maxSignificantDigits))
  return String(normalizeSignedZero(rounded))
}

export function formatSignedTerm(value) {
  const clean = normalizeSignedZero(value)
  if (clean < 0) {
    return `(${formatMathNumber(clean)})`
  }
  return formatMathNumber(clean)
}

export function formatMatrixForDisplay(matrix) {
  return matrix.map((row) => row.map((val) => formatMathNumber(val)))
}

/**
 * Formats a complex number `{ re, im }` for presentation without mutating
 * internal floating-point calculation values.
 */
export function formatComplexNumber(z, maxSignificantDigits = 6) {
  if (
    !z ||
    typeof z.re !== 'number' ||
    typeof z.im !== 'number' ||
    !Number.isFinite(z.re) ||
    !Number.isFinite(z.im)
  ) {
    return '—'
  }

  const re = normalizeSignedZero(z.re)
  const im = normalizeSignedZero(z.im)

  if (im === 0) {
    return formatMathNumber(re, maxSignificantDigits)
  }

  const absIm = Math.abs(im)
  const imMagStr = absIm === 1 ? '' : formatMathNumber(absIm, maxSignificantDigits)

  if (re === 0) {
    return im < 0 ? `−${imMagStr}i` : `${imMagStr}i`
  }

  const sign = im < 0 ? '−' : '+'
  return `${formatMathNumber(re, maxSignificantDigits)} ${sign} ${imMagStr}i`
}

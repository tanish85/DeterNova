import assert from 'node:assert/strict'
import test from 'node:test'
import { computeEigenvalues } from '../src/math/eigenvalues.js'

function assertClose(actual, expected, tol = 1e-9, label = 'value') {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `Expected ${label} (${actual}) to be within ${tol} of ${expected}`
  )
}

test('computeEigenvalues handles 1x1 positive, negative, and zero matrices', () => {
  const pos = computeEigenvalues([[4.5]])
  assert.equal(pos.status, 'ok')
  assert.equal(pos.eigenvalues.length, 1)
  assertClose(pos.eigenvalues[0].value.re, 4.5)
  assert.equal(pos.eigenvalues[0].value.im, 0)
  assert.equal(pos.eigenvalues[0].algebraicMultiplicity, 1)

  const neg = computeEigenvalues([[-7]])
  assertClose(neg.eigenvalues[0].value.re, -7)

  const zero = computeEigenvalues([[0]])
  assertClose(zero.eigenvalues[0].value.re, 0)
})

test('computeEigenvalues solves 2x2 real, repeated, rotation complex, and characteristic polynomials', () => {
  const id2 = computeEigenvalues([
    [1, 0],
    [0, 1],
  ])
  assert.equal(id2.eigenvalues.length, 1)
  assertClose(id2.eigenvalues[0].value.re, 1)
  assert.equal(id2.eigenvalues[0].algebraicMultiplicity, 2)
  assert.deepEqual(id2.characteristicPolynomial.coefficients, [1, -2, 1])

  const negReal = computeEigenvalues([
    [-3, 2],
    [2, -3],
  ])
  assert.equal(negReal.eigenvalues.length, 2)
  assertClose(negReal.eigenvalues[0].value.re, -1)
  assertClose(negReal.eigenvalues[1].value.re, -5)
  assertClose(negReal.characteristicPolynomial.trace, -6)
  assertClose(negReal.characteristicPolynomial.determinant, 5)

  // Rotation matrix [[0, -1], [1, 0]] -> +i and -i
  const rot = computeEigenvalues([
    [0, -1],
    [1, 0],
  ])
  assert.equal(rot.hasComplexEigenvalues, true)
  assert.equal(rot.eigenvalues.length, 2)
  assertClose(rot.eigenvalues[0].value.re, 0)
  assertClose(rot.eigenvalues[0].value.im, 1)
  assertClose(rot.eigenvalues[1].value.re, 0)
  assertClose(rot.eigenvalues[1].value.im, -1)

  const jordan2 = computeEigenvalues([
    [1, 1],
    [0, 1],
  ])
  assert.equal(jordan2.eigenvalues.length, 1)
  assertClose(jordan2.eigenvalues[0].value.re, 1)
  assert.equal(jordan2.eigenvalues[0].algebraicMultiplicity, 2)

  const zero2 = computeEigenvalues([
    [0, 0],
    [0, 0],
  ])
  assert.equal(zero2.eigenvalues.length, 1)
  assertClose(zero2.eigenvalues[0].value.re, 0)
  assert.equal(zero2.eigenvalues[0].algebraicMultiplicity, 2)
})

test('computeEigenvalues solves 3x3 identity, distinct, symmetric, upper-triangular, complex-pair, and zero matrices', () => {
  const id3 = computeEigenvalues([
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ])
  assert.equal(id3.eigenvalues.length, 1)
  assertClose(id3.eigenvalues[0].value.re, 1)
  assert.equal(id3.eigenvalues[0].algebraicMultiplicity, 3)

  // Symmetric matrix with 3 distinct real eigenvalues: tr = 6, λ = 6, 3, 0? Test known symmetric:
  // [[2, 1, 0], [1, 2, 0], [0, 0, 5]] -> eigenvalues 5, 3, 1
  const sym = computeEigenvalues([
    [2, 1, 0],
    [1, 2, 0],
    [0, 0, 5],
  ])
  assert.equal(sym.hasComplexEigenvalues, false)
  assert.equal(sym.eigenvalues.length, 3)
  assertClose(sym.eigenvalues[0].value.re, 5)
  assertClose(sym.eigenvalues[1].value.re, 3)
  assertClose(sym.eigenvalues[2].value.re, 1)
  assertClose(sym.characteristicPolynomial.trace, 9)
  assertClose(sym.characteristicPolynomial.determinant, 15)

  // 1 real eigenvalue (3) + complex conjugate pair (1 ± 2i)
  const mixedComplex = computeEigenvalues([
    [1, -2, 0],
    [2, 1, 0],
    [0, 0, 3],
  ])
  assert.equal(mixedComplex.hasComplexEigenvalues, true)
  assert.equal(mixedComplex.eigenvalues.length, 3)
  assertClose(mixedComplex.eigenvalues[0].value.re, 3)
  assert.equal(mixedComplex.eigenvalues[0].isReal, true)
  assertClose(mixedComplex.eigenvalues[1].value.re, 1)
  assertClose(mixedComplex.eigenvalues[1].value.im, 2)
  assertClose(mixedComplex.eigenvalues[2].value.re, 1)
  assertClose(mixedComplex.eigenvalues[2].value.im, -2)

  // Non-triangular 3x3 with repeated root (λ = 5, 2, 2) solved via depressed cubic
  const nonTriRepeated = computeEigenvalues([
    [1, 1, 0],
    [-1, 3, 0],
    [0, 0, 5],
  ])
  assert.equal(nonTriRepeated.eigenvalues.length, 2)
  assertClose(nonTriRepeated.eigenvalues[0].value.re, 5, 1e-9)
  assertClose(nonTriRepeated.eigenvalues[1].value.re, 2, 1e-9)
  assert.equal(nonTriRepeated.eigenvalues[1].algebraicMultiplicity, 2)

  // Near-zero negative discriminant within cancellation noise surfaces uncertainty
  const noisyDisc = computeEigenvalues([
    [2, 1],
    [-1 - 1e-15, 0],
  ])
  assert.equal(noisyDisc.reliabilityStatus, 'uncertain')
  assert.equal(noisyDisc.eigenvalues[0].algebraicMultiplicity, 2)
  // Clean dense integer matrix with tr=4, c2=6, det=4 -> (λ-2)(λ^2 - 2λ + 2) = λ^3 - 4λ^2 + 6λ - 4 -> roots 2, 1±i
  // Companion-like matrix: [[0, 1, 0], [0, 0, 1], [4, -6, 4]]
  const companion = computeEigenvalues([
    [0, 1, 0],
    [0, 0, 1],
    [4, -6, 4],
  ])
  assert.equal(companion.hasComplexEigenvalues, true)
  assert.equal(companion.eigenvalues.length, 3)
  assertClose(companion.eigenvalues[0].value.re, 2, 1e-9)
  assertClose(companion.eigenvalues[1].value.re, 1, 1e-9)
  assertClose(Math.abs(companion.eigenvalues[1].value.im), 1, 1e-9)

  // Upper triangular with repeated root [2, 2, 5]
  const upperTri = computeEigenvalues([
    [2, 4, -1],
    [0, 5, 3],
    [0, 0, 2],
  ])
  assert.equal(upperTri.eigenvalues.length, 2)
  assertClose(upperTri.eigenvalues[0].value.re, 5)
  assert.equal(upperTri.eigenvalues[0].algebraicMultiplicity, 1)
  assertClose(upperTri.eigenvalues[1].value.re, 2)
  assert.equal(upperTri.eigenvalues[1].algebraicMultiplicity, 2)

  // Zero 3x3
  const zero3 = computeEigenvalues([
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ])
  assert.equal(zero3.eigenvalues.length, 1)
  assertClose(zero3.eigenvalues[0].value.re, 0)
  assert.equal(zero3.eigenvalues[0].algebraicMultiplicity, 3)
})

test('computeEigenvalues preserves close distinct eigenvalues without erroneous clustering', () => {
  const closeDistinct = computeEigenvalues([
    [1, 0, 0],
    [0, 1.0000000001, 0],
    [0, 0, 2],
  ])
  assert.equal(closeDistinct.status, 'ok')
  assert.equal(
    closeDistinct.eigenvalues.length,
    3,
    'Close distinct eigenvalues 1 and 1.0000000001 must remain separate'
  )
  assertClose(closeDistinct.eigenvalues[0].value.re, 2, 1e-12)
  assertClose(closeDistinct.eigenvalues[1].value.re, 1.0000000001, 1e-12)
  assertClose(closeDistinct.eigenvalues[2].value.re, 1, 1e-12)
  assert.deepEqual(
    closeDistinct.eigenvalues.map((e) => e.algebraicMultiplicity),
    [1, 1, 1]
  )

  // Rotated symmetric matrix with 1, 1.0000000001, 2 via Q = [[s, -s, 0], [s, s, 0], [0, 0, 1]] where s = 1/sqrt(2)
  const a = 1
  const b = 1.0000000001
  const halfSum = 0.5 * (a + b)
  const halfDiff = 0.5 * (a - b)
  const rotCloseSym = computeEigenvalues([
    [halfSum, halfDiff, 0],
    [halfDiff, halfSum, 0],
    [0, 0, 2],
  ])
  assert.equal(rotCloseSym.eigenvalues.length, 3)
  assertClose(rotCloseSym.eigenvalues[0].value.re, 2, 1e-12)
  assertClose(rotCloseSym.eigenvalues[1].value.re, 1.0000000001, 1e-12)
  assertClose(rotCloseSym.eigenvalues[2].value.re, 1, 1e-12)
})

test('computeEigenvalues handles extreme scales (1e200 and 1e-200) cleanly without spurious overflow/underflow', () => {
  const huge = computeEigenvalues([
    [1e200, 0],
    [0, 2e200],
  ])
  assert.equal(huge.status, 'ok')
  assert.equal(huge.numericalFailure, false)
  assert.equal(huge.eigenvalues.length, 2)
  assertClose(huge.eigenvalues[0].value.re / 1e200, 2, 1e-12)
  assertClose(huge.eigenvalues[1].value.re / 1e200, 1, 1e-12)

  const tiny = computeEigenvalues([
    [1e-200, 0],
    [0, 3e-200],
  ])
  assert.equal(tiny.status, 'ok')
  assert.equal(tiny.numericalFailure, false)
  assert.equal(tiny.eigenvalues.length, 2)
  assertClose(tiny.eigenvalues[0].value.re / 1e-200, 3, 1e-12)
  assertClose(tiny.eigenvalues[1].value.re / 1e-200, 1, 1e-12)
})

test('computeEigenvalues rejects rectangular, 4x4..6x6, and invalid inputs cleanly', () => {
  const rect = computeEigenvalues([
    [1, 2, 3],
    [4, 5, 6],
  ])
  assert.equal(rect.status, 'unsupported')
  assert.equal(rect.isSupported, false)

  const mat4 = computeEigenvalues([
    [1, 0, 0, 0],
    [0, 2, 0, 0],
    [0, 0, 3, 0],
    [0, 0, 0, 4],
  ])
  assert.equal(mat4.status, 'unsupported')
  assert.equal(mat4.isSupported, false)

  const mat6 = computeEigenvalues(
    Array.from({ length: 6 }, (_, r) =>
      Array.from({ length: 6 }, (__, c) => (r === c ? 1 : 0))
    )
  )
  assert.equal(mat6.status, 'unsupported')

  const bad = computeEigenvalues([
    [1, NaN],
    [0, 1],
  ])
  assert.equal(bad.status, 'invalid')
  assert.equal(bad.numericalFailure, true)
})

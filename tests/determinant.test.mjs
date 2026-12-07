import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { computeDeterminant, decomposeLU } from '../src/math/determinant.js'
import { formatMathNumber, formatMatrixForDisplay } from '../src/math/numberFormat.js'

function approxEqual(a, b, relTol = 1e-9, absTol = 1e-12) {
  const diff = Math.abs(a - b)
  const scale = Math.max(Math.abs(a), Math.abs(b))
  return diff <= Math.max(absTol, relTol * scale)
}

function transpose(m) {
  return m[0].map((_, c) => m.map((row) => row[c]))
}

function matMul(A, B) {
  const n = A.length
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => {
      let sum = 0
      for (let k = 0; k < n; k += 1) sum += A[r][k] * B[k][c]
      return sum
    })
  )
}

function swapRows(m, r1, r2) {
  const copy = m.map((r) => r.slice())
  ;[copy[r1], copy[r2]] = [copy[r2], copy[r1]]
  return copy
}

function scaleRow(m, rowIdx, k) {
  return m.map((r, idx) => (idx === rowIdx ? r.map((v) => v * k) : r.slice()))
}

function replaceRow(m, targetIdx, sourceIdx, factor) {
  return m.map((r, idx) =>
    idx === targetIdx
      ? r.map((v, c) => v + factor * m[sourceIdx][c])
      : r.slice()
  )
}

describe('Determinant Engine (src/math/determinant.js & numberFormat.js)', () => {
  it('verifies core algebraic properties across dimensions', () => {
    for (let n = 1; n <= 6; n += 1) {
      const id = Array.from({ length: n }, (_, r) =>
        Array.from({ length: n }, (__, c) => (r === c ? 1 : 0))
      )
      const zero = Array.from({ length: n }, () => Array(n).fill(0))

      // 1. det(I) = 1
      assert.equal(computeDeterminant(id).value, 1)
      // 2. det(0) = 0
      assert.equal(computeDeterminant(zero).value, 0)
      assert.equal(computeDeterminant(zero).singularityStatus, 'singular')
    }

    const A = [
      [2, -1, 3, 0],
      [1, 4, -2, 5],
      [0, 3, 1, -1],
      [-2, 2, 4, 3],
    ]
    const B = [
      [1, 0, -2, 1],
      [3, 2, 1, 0],
      [-1, 4, 2, 3],
      [2, -1, 0, 2],
    ]

    const detA = computeDeterminant(A).value
    const detB = computeDeterminant(B).value

    // 3. det(A^T) = det(A)
    assert.ok(approxEqual(computeDeterminant(transpose(A)).value, detA))

    // 4. Row swap flips sign
    assert.ok(approxEqual(computeDeterminant(swapRows(A, 0, 2)).value, -detA))
    assert.ok(
      approxEqual(
        computeDeterminant(swapRows(swapRows(A, 0, 2), 1, 3)).value,
        detA
      )
    )

    // 5. Row scaling by k multiplies determinant by k
    assert.ok(approxEqual(computeDeterminant(scaleRow(A, 1, -3.5)).value, -3.5 * detA))

    // 6. Row replacement preserves determinant
    assert.ok(approxEqual(computeDeterminant(replaceRow(A, 3, 0, 2.75)).value, detA))

    // 7. Triangular determinant equals product of diagonal entries
    const tri = [
      [2, -3, 1, 4, 0],
      [0, -1, 5, 2, 1],
      [0, 0, 3, -2, 6],
      [0, 0, 0, 0.5, 2],
      [0, 0, 0, 0, -4],
    ]
    assert.ok(approxEqual(computeDeterminant(tri).value, 2 * -1 * 3 * 0.5 * -4))

    // 8. det(AB) = det(A)det(B)
    const detAB = computeDeterminant(matMul(A, B)).value
    assert.ok(approxEqual(detAB, detA * detB))
  })

  it('handles 1x1 through 6x6 including negatives and decimals', () => {
    assert.equal(computeDeterminant([[-7.25]]).value, -7.25)
    assert.ok(
      approxEqual(
        computeDeterminant([
          [-1.5, 2],
          [3, -4.5],
        ]).value,
        0.75
      )
    )
    assert.equal(
      computeDeterminant([
        [2, -1, 0],
        [1, 3, 2],
        [0, 4, 1],
      ]).value,
      -9
    )

    // 6x6 dense matrix built via row operations from diagonal [2,3,-2,4,5,-1] -> -240 after 1 swap
    const a6 = replaceRow(
      swapRows(
        [
          [2, 1, 0, -1, 0, 1],
          [0, 3, 1, 2, 1, 0],
          [0, 0, -2, 1, 3, 1],
          [0, 0, 0, 4, -1, 2],
          [0, 0, 0, 0, 5, 1],
          [0, 0, 0, 0, 0, -1],
        ],
        0,
        4
      ),
      2,
      1,
      1.5
    )
    assert.ok(approxEqual(computeDeterminant(a6).value, -240))
  })

  it('preserves small non-singular determinants and separates range limits from singularity', () => {
    const small = computeDeterminant([
      [1, 0],
      [0, 1e-16],
    ])
    assert.equal(small.value, 1e-16)
    assert.equal(small.singularityStatus, 'non-singular')
    assert.equal(small.isInvertible, true)

    const diag1e5 = computeDeterminant([
      [1e-5, 0],
      [0, 1e-5],
    ])
    assert.ok(approxEqual(diag1e5.value, 1e-10, 1e-12, 1e-22))
    assert.equal(diag1e5.singularityStatus, 'non-singular')

    const underflow = computeDeterminant([
      [1e-200, 0],
      [0, 1e-200],
    ])
    assert.equal(underflow.determinantRangeStatus, 'underflow')
    assert.equal(underflow.singularityStatus, 'non-singular')
    assert.equal(underflow.determinantSign, 1)
    assert.ok(approxEqual(underflow.log10Abs, -400))

    const overflow = computeDeterminant([
      [1e200, 0],
      [0, 1e200],
    ])
    assert.equal(overflow.determinantRangeStatus, 'overflow')
    assert.equal(overflow.singularityStatus, 'non-singular')
    assert.equal(overflow.isNearSingular, false)

    // Order-independent mantissa/exponent scaling avoids intermediate overflow
    const balanced = computeDeterminant([
      [1e200, 0, 0],
      [0, 1e200, 0],
      [0, 0, 1e-200],
    ])
    assert.ok(approxEqual(balanced.value, 1e200, 1e-12, 0))
    assert.equal(balanced.determinantRangeStatus, 'in-range')
    assert.equal(balanced.singularityStatus, 'non-singular')
  })

  it('detects near-singular cancellation and intermediate elimination overflow honestly', () => {
    const nearSing = computeDeterminant([
      [0.1, 0.3],
      [0.3, 0.9],
    ])
    assert.equal(nearSing.singularityStatus, 'near-singular')
    assert.equal(nearSing.isInvertible, null)
    assert.equal(nearSing.mathematicalInvertibility, 'undetermined')

    const elimFail = computeDeterminant([
      [1, 1e308],
      [1, -1e308],
    ])
    assert.equal(elimFail.numericalFailure, true)
    assert.equal(elimFail.singularityStatus, 'numerical-overflow')
    assert.equal(elimFail.determinantRangeStatus, 'intermediate-overflow')
    assert.equal(elimFail.value, null)
  })

  it('handles invalid/rectangular inputs and keeps formatting presentation-only', () => {
    assert.equal(
      computeDeterminant([
        [1, 2, 3],
        [4, 5, 6],
      ]).applicable,
      false
    )
    assert.equal(computeDeterminant(null).applicable, false)
    assert.equal(computeDeterminant([[1, NaN], [0, 1]]).applicable, false)

    const raw = [
      [1e-16, -0],
      [2.0000000000000004, -12.5],
    ]
    assert.deepEqual(formatMatrixForDisplay(raw), [
      ['1e-16', '0'],
      ['2', '-12.5'],
    ])
    assert.equal(raw[0][0], 1e-16)
    assert.equal(formatMathNumber(Infinity), '—')

    const snapshot = structuredClone(raw)
    decomposeLU(raw)
    assert.deepEqual(raw, snapshot)
  })
})

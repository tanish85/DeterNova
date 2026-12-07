import assert from 'node:assert/strict'
import test from 'node:test'
import { performRowReduction } from '../src/math/rowReduction.js'

function assertMatricesClose(actual, expected, tol = 1e-9) {
  assert.equal(actual.length, expected.length)
  for (let r = 0; r < actual.length; r += 1) {
    assert.equal(actual[r].length, expected[r].length)
    for (let c = 0; c < actual[r].length; c += 1) {
      assert.ok(
        Math.abs(actual[r][c] - expected[r][c]) <= tol,
        `Mismatch at (${r},${c}): got ${actual[r][c]}, expected ${expected[r][c]}`
      )
    }
  }
}

function assertValidEchelonProperties(result, tol = 1e-10) {
  const { refMatrix, rrefMatrix, pivotPositions, rows, cols } = result

  // All entries finite
  for (const mat of [refMatrix, rrefMatrix]) {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        assert.ok(Number.isFinite(mat[r][c]), `Non-finite value at (${r},${c})`)
      }
    }
  }

  // Strictly increasing pivot rows & columns
  for (let i = 0; i < pivotPositions.length; i += 1) {
    assert.equal(pivotPositions[i].row, i)
    if (i > 0) {
      assert.ok(pivotPositions[i].col > pivotPositions[i - 1].col)
    }
  }

  // Zero below pivots in REF and unit + zero above/below pivots in RREF
  for (const pos of pivotPositions) {
    assert.notEqual(refMatrix[pos.row][pos.col], 0)
    assert.ok(Math.abs(rrefMatrix[pos.row][pos.col] - 1) <= tol)
    for (let r = pos.row + 1; r < rows; r += 1) {
      assert.ok(Math.abs(refMatrix[r][pos.col]) <= tol)
      assert.ok(Math.abs(rrefMatrix[r][pos.col]) <= tol)
    }
    for (let r = 0; r < pos.row; r += 1) {
      assert.ok(Math.abs(rrefMatrix[r][pos.col]) <= tol)
    }
  }

  // All rows below rank are all zero
  for (let r = pivotPositions.length; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      assert.ok(Math.abs(refMatrix[r][c]) <= tol)
      assert.ok(Math.abs(rrefMatrix[r][c]) <= tol)
    }
  }
}

test('performRowReduction handles 1x1 nonzero and zero matrices', () => {
  const nonzero = performRowReduction([[5]])
  assert.equal(nonzero.pivotPositions.length, 1)
  assertMatricesClose(nonzero.rrefMatrix, [[1]])
  assert.equal(nonzero.numericalFailure, false)

  const zero = performRowReduction([[0]])
  assert.equal(zero.pivotPositions.length, 0)
  assertMatricesClose(zero.rrefMatrix, [[0]])
})

test('performRowReduction reduces 2x2 full-rank, rank-1, and zero matrices', () => {
  const full = performRowReduction([
    [2, 1],
    [1, 3],
  ])
  assert.equal(full.pivotPositions.length, 2)
  assertValidEchelonProperties(full)
  assertMatricesClose(full.rrefMatrix, [
    [1, 0],
    [0, 1],
  ])

  const dependent = performRowReduction([
    [1, 2],
    [2, 4],
  ])
  assert.equal(dependent.pivotPositions.length, 1)
  assertValidEchelonProperties(dependent)
  assertMatricesClose(dependent.rrefMatrix, [
    [1, 2],
    [0, 0],
  ])

  const zero = performRowReduction([
    [0, 0],
    [0, 0],
  ])
  assert.equal(zero.pivotPositions.length, 0)
  assertValidEchelonProperties(zero)
})

test('performRowReduction applies partial pivoting on 3x3 matrices and detects rank 3, 2, 1, 0', () => {
  const perm = performRowReduction([
    [0, 0, 2],
    [1, 3, -1],
    [0, 4, 2],
  ])
  assert.equal(perm.pivotPositions.length, 3)
  assert.ok(perm.operations.some((op) => op.operationType === 'swap'))
  assertValidEchelonProperties(perm)
  assertMatricesClose(perm.rrefMatrix, [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ])

  const rank2 = performRowReduction([
    [1, 2, 3],
    [2, 4, 6],
    [0, 1, 1],
  ])
  assert.equal(rank2.pivotPositions.length, 2)
  assertValidEchelonProperties(rank2)
  assertMatricesClose(rank2.rrefMatrix, [
    [1, 0, 1],
    [0, 1, 1],
    [0, 0, 0],
  ])

  const rank1 = performRowReduction([
    [1, -2, 3],
    [-2, 4, -6],
    [3, -6, 9],
  ])
  assert.equal(rank1.pivotPositions.length, 1)
  assertValidEchelonProperties(rank1)

  const zero3 = performRowReduction([
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ])
  assert.equal(zero3.pivotPositions.length, 0)
  assertValidEchelonProperties(zero3)
})

test('performRowReduction handles wide and tall rectangular matrices (2x4, 4x2, 3x5, 5x3, 3x4)', () => {
  const wide = performRowReduction([
    [1, 2, 0, 3],
    [2, 4, 1, 7],
  ])
  assert.equal(wide.pivotPositions.length, 2)
  assert.deepEqual(
    wide.pivotPositions.map((p) => p.col),
    [0, 2]
  )
  assertValidEchelonProperties(wide)

  const tall = performRowReduction([
    [1, 2],
    [2, 4],
    [0, 1],
    [3, 7],
  ])
  assert.equal(tall.pivotPositions.length, 2)
  assertValidEchelonProperties(tall)
  assertMatricesClose(tall.rrefMatrix, [
    [1, 0],
    [0, 1],
    [0, 0],
    [0, 0],
  ])

  const rect3x5 = performRowReduction([
    [1, 0, 2, 0, 1],
    [0, 1, -1, 0, 2],
    [2, 1, 3, 1, 5],
  ])
  assert.equal(rect3x5.pivotPositions.length, 3)
  assertValidEchelonProperties(rect3x5)

  const rect3x4Def = performRowReduction([
    [1, 2, -1, 3],
    [2, 4, -2, 6],
    [-1, -2, 1, -3],
  ])
  assert.equal(rect3x4Def.pivotPositions.length, 1)
  assertValidEchelonProperties(rect3x4Def)
})

test('performRowReduction scales cleanly to 6x6 matrices', () => {
  const mat6 = [
    [2, 0, 0, 0, 0, 0],
    [0, 1, 2, 0, 0, 0],
    [0, 0, 3, 0, 0, 0],
    [0, 0, 0, 4, 1, 0],
    [0, 0, 0, 2, 0.5, 0],
    [0, 0, 0, 0, 0, 5],
  ]
  const res = performRowReduction(mat6)
  assert.equal(res.pivotPositions.length, 5)
  assertValidEchelonProperties(res)
})

test('performRowReduction uses per-row scale-aware tolerance for mixed-magnitude and tiny rows', () => {
  const diagExtreme = performRowReduction([
    [1, 0],
    [0, 1e-16],
  ])
  assert.equal(diagExtreme.pivotPositions.length, 2)
  assertMatricesClose(diagExtreme.rrefMatrix, [
    [1, 0],
    [0, 1],
  ])

  const mixedScale = performRowReduction([
    [1e8, 0],
    [0, 1e-8],
  ])
  assert.equal(mixedScale.pivotPositions.length, 2)
  assertMatricesClose(mixedScale.rrefMatrix, [
    [1, 0],
    [0, 1],
  ])

  const uniformSmall = performRowReduction([
    [1e-12, 0],
    [0, 1e-12],
  ])
  assert.equal(uniformSmall.pivotPositions.length, 2)
  assertMatricesClose(uniformSmall.rrefMatrix, [
    [1, 0],
    [0, 1],
  ])
})

test('performRowReduction detects floating-point cancellation residuals and keeps original matrix immutable', () => {
  const input = [
    [1, 1],
    [1, 1 + 1e-15],
  ]
  const snapshot = JSON.stringify(input)

  const res = performRowReduction(input)
  assert.equal(JSON.stringify(input), snapshot)
  assert.equal(res.hasToleranceZeroing, true)
  assert.equal(res.pivotPositions.length, 1)

  const separated = performRowReduction([
    [1, 1],
    [1, 1 + 1e-12],
  ])
  assert.equal(separated.pivotPositions.length, 2)
  assert.equal(separated.hasSmallRelativePivot, true)
})

test('performRowReduction halts cleanly on non-finite intermediate overflow', () => {
  const refOverflow = performRowReduction([
    [1e300, 1e308],
    [1e300, -1e308],
  ])
  assert.equal(refOverflow.numericalFailure, true)
  assert.ok(refOverflow.operations.some((op) => op.operationType === 'halt'))
})

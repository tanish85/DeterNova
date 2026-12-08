import assert from 'node:assert/strict'
import test from 'node:test'
import { computeDeterminant } from '../src/math/determinant.js'
import {
  addMatrices,
  computeAdjugate,
  computeMinorsAndCofactors,
  computeToolkitDeterminant,
  computeTrace,
  invertMatrix,
  multiplyMatrices,
  runToolkitOperation,
  scaleMatrix,
  subtractMatrices,
  transposeMatrix,
} from '../src/math/matrixToolkit.js'
import { initialStudioState, studioReducer } from '../src/state/studioReducer.js'

function assertMatricesClose(actual, expected, tol = 1e-10) {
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

test('transposeMatrix handles square and rectangular matrices immutably', () => {
  const rect = [
    [1, 2, 3],
    [4, 5, 6],
  ]
  const snap = JSON.stringify(rect)
  const res = transposeMatrix(rect)

  assert.equal(res.status, 'ok')
  assert.deepEqual(res.outputDimensions, { rows: 3, cols: 2 })
  assert.deepEqual(res.resultMatrix, [
    [1, 4],
    [2, 5],
    [3, 6],
  ])
  assert.equal(JSON.stringify(rect), snap)
})

test('addMatrices and subtractMatrices enforce dimension compatibility cleanly', () => {
  const A = [
    [1, -2, 3],
    [4, 0, -1],
  ]
  const B = [
    [5, 2, -1],
    [-2, 3, 4],
  ]

  const sum = addMatrices(A, B)
  assert.equal(sum.status, 'ok')
  assert.deepEqual(sum.resultMatrix, [
    [6, 0, 2],
    [2, 3, 3],
  ])

  const diff = subtractMatrices(A, B)
  assert.equal(diff.status, 'ok')
  assert.deepEqual(diff.resultMatrix, [
    [-4, -4, 4],
    [6, -3, -5],
  ])

  const mismatch = addMatrices(A, [
    [1, 2],
    [3, 4],
  ])
  assert.equal(mismatch.status, 'dimension-mismatch')
  assert.equal(mismatch.resultMatrix, null)
})

test('multiplyMatrices handles rectangular products and detects incompatible inner dimensions', () => {
  const A = [
    [1, 2, 3],
    [4, 5, 6],
  ] // 2x3
  const B = [
    [7, 8],
    [9, 10],
    [11, 12],
  ] // 3x2

  const prod = multiplyMatrices(A, B)
  assert.equal(prod.status, 'ok')
  assert.deepEqual(prod.outputDimensions, { rows: 2, cols: 2 })
  assert.deepEqual(prod.resultMatrix, [
    [58, 64],
    [139, 154],
  ])

  const bad = multiplyMatrices(A, [
    [1, 2],
    [3, 4],
  ])
  assert.equal(bad.status, 'dimension-mismatch')
})

test('scaleMatrix handles positive, negative, zero, and overflow detection', () => {
  const A = [
    [2, -4],
    [0, 6],
  ]
  const res = scaleMatrix(A, -0.5)
  assert.equal(res.status, 'ok')
  assert.deepEqual(res.resultMatrix, [
    [-1, 2],
    [0, -3],
  ])

  const ovf = scaleMatrix([[1e308]], 10)
  assert.equal(ovf.status, 'numerical-failure')
})

test('invertMatrix computes exact/verified inverses and rejects singular & flags near-singular matrices', () => {
  const id = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
  const invId = invertMatrix(id)
  assert.equal(invId.status, 'ok')
  assertMatricesClose(invId.resultMatrix, id)

  const mat = [
    [4, 7],
    [2, 6],
  ]
  const invMat = invertMatrix(mat)
  assert.equal(invMat.status, 'ok')
  assertMatricesClose(invMat.resultMatrix, [
    [0.6, -0.7],
    [-0.2, 0.4],
  ])
  assert.ok(invMat.verificationResidual <= 1e-12)

  // Singular matrix must NEVER return a fabricated inverse
  const singular = [
    [1, 2],
    [2, 4],
  ]
  const invSing = invertMatrix(singular)
  assert.equal(invSing.status, 'singular')
  assert.equal(invSing.resultMatrix, null)

  // Rectangular matrix rejected
  const rect = [
    [1, 2, 3],
    [4, 5, 6],
  ]
  assert.equal(invertMatrix(rect).status, 'unsupported-shape')

  // Near-singular cancellation flagged uncertain
  const nearSing = invertMatrix([
    [1, 1],
    [1, 1 + 1e-12],
  ])
  assert.equal(nearSing.status, 'ok')
  assert.equal(nearSing.reliabilityStatus, 'uncertain')
})

test('computeTrace, computeToolkitDeterminant, minors/cofactors, and adjugate satisfy algebraic identities', () => {
  const A = [
    [2, -1, 0],
    [1, 3, 4],
    [-2, 0, 5],
  ]

  const tr = computeTrace(A)
  assert.equal(tr.status, 'ok')
  assert.equal(tr.scalarValue, 10)

  const tkDet = computeToolkitDeterminant(A)
  const canonicalDet = computeDeterminant(A)
  assert.equal(tkDet.status, 'ok')
  assert.equal(tkDet.scalarValue, canonicalDet.value)

  const mc = computeMinorsAndCofactors(A)
  assert.equal(mc.status, 'ok')
  assert.equal(mc.resultKind, 'matrix-pair')

  const adj = computeAdjugate(A)
  assert.equal(adj.status, 'ok')
  assert.ok(adj.identityResidual <= 1e-11)
  assert.ok(adj.formula.includes('Cᵀ'))

  // Compare adj(A)/det(A) against inverse
  const inv = invertMatrix(A)
  const scaledAdj = scaleMatrix(adj.resultMatrix, 1 / canonicalDet.value).resultMatrix
  assertMatricesClose(scaledAdj, inv.resultMatrix, 1e-10)
})

test('runToolkitOperation handles invalid entries and studioReducer applies explicit result safely', () => {
  const bad = runToolkitOperation('transpose', [
    [1, NaN],
    [2, 3],
  ])
  assert.equal(bad.status, 'invalid')

  let state = initialStudioState
  state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'toolkit' })
  state = studioReducer(state, {
    type: 'ENTER_WORKSPACE_WITH_SIZE',
    rows: 2,
    cols: 3,
  })

  // Running transpose on 2x3 produces 3x2 WITHOUT mutating canonical state
  const tp = transposeMatrix(state.matrix)
  assert.equal(state.dimensions.rows, 2)
  assert.equal(state.dimensions.cols, 3)

  // Explicit "Use result as current matrix" updates dimensions & canonical state cleanly
  state = studioReducer(state, { type: 'SET_MATRIX', matrix: tp.resultMatrix })
  assert.deepEqual(state.dimensions, { rows: 3, cols: 2 })
  assert.deepEqual(state.matrix, tp.resultMatrix)
})

test('minors, cofactors, and adjugate handle 1x1 empty-minor convention and singular matrices accurately', () => {
  const mc1 = computeMinorsAndCofactors([[5]])
  assert.equal(mc1.status, 'ok')
  assert.deepEqual(mc1.secondaryMatrix, [[1]])
  assert.deepEqual(mc1.resultMatrix, [[1]])

  const adj1 = computeAdjugate([[-3]])
  assert.equal(adj1.status, 'ok')
  assert.deepEqual(adj1.resultMatrix, [[1]])
  assert.equal(adj1.identityResidual, 0)

  // Singular matrix has det = 0, adj = [[4, -2], [-2, 1]], and A * adj(A) = 0
  const singular = [
    [1, 2],
    [2, 4],
  ]
  const adjSing = computeAdjugate(singular)
  assert.equal(adjSing.status, 'ok')
  assert.deepEqual(adjSing.resultMatrix, [
    [4, -2],
    [-2, 1],
  ])
  assert.equal(adjSing.identityResidual, 0)
})

test('invertMatrix performs partial-pivoting row swaps and computes exact matrix infinity-norm residuals', () => {
  const swapMat = [
    [0, 1],
    [1, 0],
  ]
  const invSwap = invertMatrix(swapMat)
  assert.equal(invSwap.status, 'ok')
  assertMatricesClose(invSwap.resultMatrix, swapMat)
  assert.equal(invSwap.verificationResidual, 0)

  // Zero (0,0) forces partial-pivoting row swap; floating-point inverse has small residual
  const mat3 = [
    [0, 2, 1],
    [1, -1, 3],
    [4, 1, -2],
  ]
  const inv3 = invertMatrix(mat3)
  assert.equal(inv3.status, 'ok')

  // Independently compute ||A * A⁻¹ - I||_∞ = max_i sum_j |(A*A⁻¹ - I)_ij|
  const prod = multiplyMatrices(mat3, inv3.resultMatrix).resultMatrix
  let expectedInf = 0
  for (let r = 0; r < 3; r += 1) {
    let rowSum = 0
    for (let c = 0; c < 3; c += 1) {
      rowSum += Math.abs(prod[r][c] - (r === c ? 1 : 0))
    }
    if (rowSum > expectedInf) expectedInf = rowSum
  }
  assert.ok(Math.abs(inv3.verificationResidual - expectedInf) <= 1e-16)
  assert.ok(inv3.verificationResidual <= 1e-12)

  // Verify adjugate uses exact infinity norm on A * adj(A) - det(A)I as well
  const adj3 = computeAdjugate(mat3)
  const det3 = computeDeterminant(mat3).value
  const adjProd = multiplyMatrices(mat3, adj3.resultMatrix).resultMatrix
  let expectedAdjInf = 0
  for (let r = 0; r < 3; r += 1) {
    let rowSum = 0
    for (let c = 0; c < 3; c += 1) {
      rowSum += Math.abs(adjProd[r][c] - (r === c ? det3 : 0))
    }
    if (rowSum > expectedAdjInf) expectedAdjInf = rowSum
  }
  assert.ok(Math.abs(adj3.identityResidual - expectedAdjInf) <= 1e-16)
})

test('multiplyMatrices leaves both A and B strictly immutable', () => {
  const A = [
    [1.5, -2, 0.5],
    [3, 4, -1],
  ]
  const B = [
    [2, 0],
    [-1, 5],
    [4, 2],
  ]
  const snapA = JSON.stringify(A)
  const snapB = JSON.stringify(B)

  const res = multiplyMatrices(A, B)
  assert.equal(res.status, 'ok')
  assert.equal(JSON.stringify(A), snapA)
  assert.equal(JSON.stringify(B), snapB)
})

test('studioReducer SET_MATRIX strictly validates dimensions and rejects malformed inputs without modifying state', () => {
  let state = studioReducer(initialStudioState, {
    type: 'SET_MATRIX',
    matrix: [
      [1, 2, 3],
      [4, 5, 6],
    ],
  })
  assert.deepEqual(state.dimensions, { rows: 2, cols: 3 })
  assert.deepEqual(state.matrix, [
    [1, 2, 3],
    [4, 5, 6],
  ])
  assert.equal(state.mode, 'math')

  const invalidCases = [
    [],
    [[]],
    null,
    'not-an-array',
    [[1, 2], [3]], // ragged row length
    [[1], [2, 3]], // ragged expansion
    Array.from({ length: 7 }, () => [1, 2]), // oversized rows (>6)
    [[1, 2, 3, 4, 5, 6, 7]], // oversized cols (>6)
    [['1', 2]], // non-numeric string
    [[null, 2]], // null entry
    [[NaN, 1]], // NaN
    [[1, Infinity]], // Infinity
  ]

  for (const badMatrix of invalidCases) {
    const next = studioReducer(state, { type: 'SET_MATRIX', matrix: badMatrix })
    assert.strictEqual(
      next,
      state,
      `SET_MATRIX must reject malformed input and preserve previous state reference: ${JSON.stringify(badMatrix)}`
    )
  }
})

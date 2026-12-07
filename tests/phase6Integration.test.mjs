import assert from 'node:assert/strict'
import test from 'node:test'
import { computeDeterminant } from '../src/math/determinant.js'
import { computeDiagonalization } from '../src/math/diagonalization.js'
import { computeEigenDecomposition } from '../src/math/eigenvectors.js'
import { computeMatrixRank } from '../src/math/matrixRank.js'
import { computeQuadraticForm } from '../src/math/quadraticForms.js'
import { initialStudioState, studioReducer } from '../src/state/studioReducer.js'
import {
  buildDiagonalization2DGeometry,
  buildDiagonalization3DGeometry,
} from '../src/visualization/diagonalizationGeometry.js'
import { DEFAULT_CAMERA_3D } from '../src/visualization/geometry3D.js'
import {
  buildQuadratic2DGeometry,
  buildQuadratic3DGeometry,
} from '../src/visualization/quadraticFormGeometry.js'

test('buildDiagonalization2DGeometry & 3D handle real bases cleanly and refuse fake bases for defective/complex', () => {
  const mat2 = [
    [2, 1],
    [1, 2],
  ]
  const g2 = buildDiagonalization2DGeometry(mat2, computeDiagonalization(mat2))
  assert.equal(g2.isRealDiagonalizable, true)
  assert.equal(g2.eigenBasis.length, 2)
  assert.ok(g2.probe !== null)

  const rot2 = [
    [0, -1],
    [1, 0],
  ]
  const g2Rot = buildDiagonalization2DGeometry(rot2, computeDiagonalization(rot2))
  assert.equal(g2Rot.isRealDiagonalizable, false)
  assert.equal(g2Rot.eigenBasis.length, 0)

  const mat3 = [
    [2, 0, 0],
    [0, 3, 1],
    [0, 1, 3],
  ]
  const g3 = buildDiagonalization3DGeometry(
    mat3,
    computeDiagonalization(mat3),
    DEFAULT_CAMERA_3D
  )
  assert.equal(g3.isRealDiagonalizable, true)
  assert.equal(g3.eigenBasis.length, 3)
  assert.ok(g3.probe !== null)
})

test('buildQuadratic2DGeometry & 3D produce valid finite conic and surface geometries across topologies', () => {
  const posDef2 = computeQuadraticForm([
    [3, 1],
    [1, 3],
  ])
  const gPos2 = buildQuadratic2DGeometry(posDef2)
  assert.equal(gPos2.isBounded, true)
  assert.ok(gPos2.curves.length >= 3)

  const indef2 = computeQuadraticForm([
    [1, 2],
    [2, 1],
  ])
  const gIndef2 = buildQuadratic2DGeometry(indef2)
  assert.equal(gIndef2.isBounded, false)
  assert.equal(gIndef2.asymptotes.length, 2)

  const oneSheet3 = computeQuadraticForm([
    [2, 0, 0],
    [0, 1, 0],
    [0, 0, -2],
  ])
  const g3One = buildQuadratic3DGeometry(oneSheet3, DEFAULT_CAMERA_3D)
  assert.equal(g3One.surfaceType, 'one-sheet-hyperboloid')
  assert.equal(g3One.isBounded, false)
  assert.ok(g3One.faces.length > 0)

  const ellip3 = computeQuadraticForm([
    [3, 1, 0],
    [1, 3, 0],
    [0, 0, 2],
  ])
  const g3Ellip = buildQuadratic3DGeometry(ellip3, DEFAULT_CAMERA_3D)
  assert.equal(g3Ellip.surfaceType, 'ellipsoid')
  assert.equal(g3Ellip.isBounded, true)
  assert.ok(g3Ellip.faces.length > 0)
})

test('studioReducer shares canonical matrix seamlessly across all five implemented modules without regressions', () => {
  let state = initialStudioState
  state = studioReducer(state, { type: 'ENTER_WORKSPACE_WITH_SIZE', rows: 3, cols: 3 })
  state = studioReducer(state, { type: 'UPDATE_MATRIX_CELL', row: 0, col: 0, rawValue: '5' })

  for (const modId of ['determinants', 'rank', 'eigen', 'diagonalization', 'quadraticForms']) {
    state = studioReducer(state, { type: 'SET_MODULE', moduleId: modId })
    state = studioReducer(state, { type: 'SET_MODE', mode: 'visualize' })
    state = studioReducer(state, { type: 'SET_MODE', mode: 'math' })
    assert.equal(state.activeModule, modId)
    assert.equal(state.matrix[0][0], 5)
  }

  // Verify existing engines still evaluate the shared matrix cleanly
  assert.equal(computeDeterminant(state.matrix).numericalFailure, false)
  assert.equal(computeMatrixRank(state.matrix).rank, 3)
  assert.equal(computeEigenDecomposition(state.matrix).status, 'ok')
  assert.equal(computeDiagonalization(state.matrix).status, 'ok')
  assert.equal(computeQuadraticForm(state.matrix).status, 'ok')
})

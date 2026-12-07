import assert from 'node:assert/strict'
import test from 'node:test'
import { computeDeterminant } from '../src/math/determinant.js'
import { computeEigenDecomposition } from '../src/math/eigenvectors.js'
import { computeMatrixRank } from '../src/math/matrixRank.js'
import { initialStudioState, studioReducer } from '../src/state/studioReducer.js'
import { DEFAULT_CAMERA_3D } from '../src/visualization/geometry3D.js'
import {
  buildEigen2DGeometry,
  buildEigen3DGeometry,
} from '../src/visualization/eigenGeometry.js'

test('buildEigen2DGeometry accurately depicts scaling, reversal, full plane, and complex rotation absence', () => {
  // Real negative + positive eigenvalues
  const mat = [
    [2, 0],
    [0, -1],
  ]
  const geomReal = buildEigen2DGeometry(mat, computeEigenDecomposition(mat))
  assert.equal(geomReal.hasComplexEigenvalues, false)
  assert.equal(geomReal.eigenItems.length, 2)
  const negItem = geomReal.eigenItems.find((e) => e.lambda < 0)
  assert.equal(negItem.isReversed, true)

  // Uniform scaling (full plane eigenspace)
  const uniform = [
    [3, 0],
    [0, 3],
  ]
  const geomFull = buildEigen2DGeometry(
    uniform,
    computeEigenDecomposition(uniform)
  )
  assert.equal(geomFull.isFullPlaneEigenspace, true)

  // Complex rotation matrix must never emit real eigenvector arrows
  const rot = [
    [0, -1],
    [1, 0],
  ]
  const geomRot = buildEigen2DGeometry(rot, computeEigenDecomposition(rot))
  assert.equal(geomRot.hasComplexEigenvalues, true)
  assert.equal(geomRot.eigenItems.length, 0)
  assert.equal(geomRot.complexEigenEntries.length, 2)
})

test('buildEigen3DGeometry represents real eigendirections and real invariant plane for complex pairs', () => {
  const mat3 = [
    [1, -2, 0],
    [2, 1, 0],
    [0, 0, 3],
  ]
  const geom3 = buildEigen3DGeometry(
    mat3,
    computeEigenDecomposition(mat3),
    DEFAULT_CAMERA_3D
  )
  assert.equal(geom3.hasComplexEigenvalues, true)
  assert.equal(geom3.eigenItems.length, 1) // Only the real λ=3 direction
  assert.equal(geom3.complexEigenEntries.length, 2)
  assert.ok(geom3.complexInvariantPlane !== null)
  assert.ok(geom3.complexInvariantPlane.gridLines.length > 0)
})

test('studioReducer preserves shared matrix when switching between Determinants, Matrix Rank, and Eigenvalues', () => {
  let state = initialStudioState
  state = studioReducer(state, { type: 'ENTER_WORKSPACE_WITH_SIZE', rows: 3, cols: 3 })
  state = studioReducer(state, { type: 'UPDATE_MATRIX_CELL', row: 0, col: 0, rawValue: '4' })
  state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'eigen' })
  assert.equal(state.activeModule, 'eigen')
  assert.equal(state.matrix[0][0], 4)

  state = studioReducer(state, { type: 'SET_MODE', mode: 'math' })
  assert.equal(state.mode, 'math')

  state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'rank' })
  assert.equal(computeMatrixRank(state.matrix).rank >= 1, true)

  state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'determinants' })
  assert.equal(computeDeterminant(state.matrix).numericalFailure, false)

  state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'eigen' })
  assert.equal(state.matrix[0][0], 4)
})

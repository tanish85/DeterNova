import assert from 'node:assert/strict'
import test from 'node:test'
import { computeDeterminant } from '../src/math/determinant.js'
import { computeMatrixRank } from '../src/math/matrixRank.js'
import { DEFAULT_CAMERA_3D } from '../src/visualization/geometry3D.js'
import {
  buildRank2DGeometry,
  buildRank3DGeometry,
} from '../src/visualization/rankGeometry.js'
import { initialStudioState, studioReducer } from '../src/state/studioReducer.js'

test('buildRank2DGeometry differentiates Rank 2 plane, Rank 1 line collapse, and Rank 0 origin', () => {
  const fullMat = [
    [2, 0.5],
    [0.5, 1.5],
  ]
  const fullGeom = buildRank2DGeometry(fullMat, computeMatrixRank(fullMat))
  assert.equal(fullGeom.rank, 2)
  assert.equal(fullGeom.spanMode, 'plane')
  assert.equal(fullGeom.showPolygonFill, true)
  assert.equal(fullGeom.showLineSpan, false)

  const lineMat = [
    [1, 2],
    [2, 4],
  ]
  const lineGeom = buildRank2DGeometry(lineMat, computeMatrixRank(lineMat))
  assert.equal(lineGeom.rank, 1)
  assert.equal(lineGeom.spanMode, 'line')
  assert.equal(lineGeom.showPolygonFill, false)
  assert.equal(lineGeom.showLineSpan, true)
  assert.ok(lineGeom.lineSpan !== null)

  const zeroMat = [
    [0, 0],
    [0, 0],
  ]
  const zeroGeom = buildRank2DGeometry(zeroMat, computeMatrixRank(zeroMat))
  assert.equal(zeroGeom.rank, 0)
  assert.equal(zeroGeom.spanMode, 'origin')
  assert.equal(zeroGeom.showPolygonFill, false)
  assert.equal(zeroGeom.showOriginCollapse, true)

  const scaledMat = [
    [1e8, 0],
    [0, 2e8],
  ]
  const scaledGeom = buildRank2DGeometry(scaledMat, computeMatrixRank(scaledMat))
  assert.equal(scaledGeom.isNormalized, true)
})

test('buildRank3DGeometry differentiates Rank 3 volume, Rank 2 plane, Rank 1 line, and Rank 0 origin', () => {
  const r3Mat = [
    [1, 0, 0],
    [0, 2, 0],
    [0, 0, 3],
  ]
  const r3 = buildRank3DGeometry(r3Mat, computeMatrixRank(r3Mat), DEFAULT_CAMERA_3D)
  assert.equal(r3.spanMode, 'volume')
  assert.equal(r3.showVolume, true)
  assert.equal(r3.showPlane, false)
  assert.equal(r3.showLine, false)

  const r2Mat = [
    [1, 0, 1],
    [0, 1, 1],
    [0, 0, 0],
  ]
  const r2 = buildRank3DGeometry(r2Mat, computeMatrixRank(r2Mat), DEFAULT_CAMERA_3D)
  assert.equal(r2.spanMode, 'plane')
  assert.equal(r2.showVolume, false)
  assert.equal(r2.showPlane, true)
  assert.ok(r2.planePatch !== null)

  const r1Mat = [
    [1, 2, -1],
    [2, 4, -2],
    [-1, -2, 1],
  ]
  const r1 = buildRank3DGeometry(r1Mat, computeMatrixRank(r1Mat), DEFAULT_CAMERA_3D)
  assert.equal(r1.spanMode, 'line')
  assert.equal(r1.showVolume, false)
  assert.equal(r1.showPlane, false)
  assert.equal(r1.showLine, true)
  assert.ok(r1.lineSpan !== null)

  const r0Mat = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  const r0 = buildRank3DGeometry(r0Mat, computeMatrixRank(r0Mat), DEFAULT_CAMERA_3D)
  assert.equal(r0.spanMode, 'origin')
  assert.equal(r0.showOriginCollapse, true)
})

test('Rank agrees with determinant singularity on well-conditioned square matrices', () => {
  const nonSingular = [
    [2, 1, 0],
    [1, 3, 1],
    [0, 1, 2],
  ]
  const detNS = computeDeterminant(nonSingular)
  const rankNS = computeMatrixRank(nonSingular)
  assert.equal(detNS.singularityStatus, 'non-singular')
  assert.equal(rankNS.rank, 3)

  const singular = [
    [1, 2, 3],
    [2, 4, 6],
    [1, 1, 1],
  ]
  const detS = computeDeterminant(singular)
  const rankS = computeMatrixRank(singular)
  assert.equal(detS.singularityStatus, 'singular')
  assert.ok(rankS.rank < 3)
})

test('studioReducer preserves matrix when switching to Matrix Rank and across rectangular dimensions', () => {
  let state = initialStudioState
  state = studioReducer(state, { type: 'ENTER_WORKSPACE_WITH_SIZE', rows: 2, cols: 4 })
  state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'rank' })
  assert.equal(state.activeModule, 'rank')
  assert.deepEqual(state.dimensions, { rows: 2, cols: 4 })

  state = studioReducer(state, { type: 'SET_MODE', mode: 'visualize' })
  assert.equal(state.mode, 'visualize')
  state = studioReducer(state, { type: 'SET_MODE', mode: 'math' })
  assert.equal(state.mode, 'math')

  state = studioReducer(state, { type: 'UPDATE_MATRIX_CELL', row: 0, col: 0, rawValue: '3' })
  state = studioReducer(state, { type: 'COMMIT_MATRIX_CELL', row: 0, col: 0 })
  state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'determinants' })
  state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'rank' })
  assert.equal(state.matrix[0][0], 3)
})

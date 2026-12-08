import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createErrorBoundaryState,
  deriveErrorStateFromError,
  retryErrorBoundaryState,
} from '../src/state/errorBoundaryState.js'
import { computeDiagonalization } from '../src/math/diagonalization.js'
import { computeEigenDecomposition } from '../src/math/eigenvectors.js'
import { computeMatrixRank } from '../src/math/matrixRank.js'
import { computeQuadraticForm } from '../src/math/quadraticForms.js'
import { MODULE_DEFINITIONS } from '../src/state/studioConfig.js'
import { initialStudioState, studioReducer } from '../src/state/studioReducer.js'
import {
  buildDiagonalization3DGeometry,
} from '../src/visualization/diagonalizationGeometry.js'
import {
  buildEigen3DGeometry,
} from '../src/visualization/eigenGeometry.js'
import {
  DEFAULT_CAMERA_3D,
  projectScene3D,
} from '../src/visualization/geometry3D.js'
import {
  buildQuadratic3DGeometry,
} from '../src/visualization/quadraticFormGeometry.js'
import {
  buildRank3DGeometry,
} from '../src/visualization/rankGeometry.js'

function assertValid3DSceneContract(scene3D, label) {
  assert.ok(scene3D && typeof scene3D === 'object', `${label}: scene3D must exist`)
  assert.ok(
    Number.isFinite(scene3D.origin?.sx) && Number.isFinite(scene3D.origin?.sy),
    `${label}: origin must have finite sx, sy`
  )
  assert.ok(Array.isArray(scene3D.gridLines) && scene3D.gridLines.length > 0)
  for (const gl of scene3D.gridLines) {
    assert.ok(
      Number.isFinite(gl.x1) &&
        Number.isFinite(gl.y1) &&
        Number.isFinite(gl.x2) &&
        Number.isFinite(gl.y2),
      `${label}: gridLine ${gl.id} must have flat finite x1, y1, x2, y2`
    )
    assert.equal(typeof gl.isMajor, 'boolean', `${label}: gridLine must have boolean isMajor`)
  }
  assert.ok(Array.isArray(scene3D.unitEdges) && scene3D.unitEdges.length === 12)
  for (const edge of scene3D.unitEdges) {
    assert.ok(
      Number.isFinite(edge.x1) &&
        Number.isFinite(edge.y1) &&
        Number.isFinite(edge.x2) &&
        Number.isFinite(edge.y2),
      `${label}: unitEdge ${edge.id} must have flat finite x1, y1, x2, y2`
    )
  }
  assert.ok(Array.isArray(scene3D.axes) && scene3D.axes.length === 3)
  for (const axis of scene3D.axes) {
    assert.ok(
      Number.isFinite(axis.neg?.sx) &&
        Number.isFinite(axis.neg?.sy) &&
        Number.isFinite(axis.pos?.sx) &&
        Number.isFinite(axis.pos?.sy) &&
        Number.isFinite(axis.labelPos?.sx) &&
        Number.isFinite(axis.labelPos?.sy),
      `${label}: axis ${axis.id} must have finite neg, pos, labelPos endpoints`
    )
  }
}

test('projectScene3D and all four 3D visualization scene builders enforce flat coordinate contracts', () => {
  const mat3 = [
    [2, 1, 0],
    [1, 2, 0],
    [0, 0, -3],
  ]

  const baseScene = projectScene3D(mat3, DEFAULT_CAMERA_3D)
  assertValid3DSceneContract(baseScene, 'Determinants base projectScene3D')

  const rankGeom = buildRank3DGeometry(mat3, computeMatrixRank(mat3), DEFAULT_CAMERA_3D)
  assertValid3DSceneContract(rankGeom.scene3D, 'Matrix Rank 3D')

  const eigenGeom = buildEigen3DGeometry(
    mat3,
    computeEigenDecomposition(mat3),
    DEFAULT_CAMERA_3D
  )
  assertValid3DSceneContract(eigenGeom.scene3D, 'Eigenvalues 3D')

  const diagGeom = buildDiagonalization3DGeometry(
    mat3,
    computeDiagonalization(mat3),
    DEFAULT_CAMERA_3D
  )
  assertValid3DSceneContract(diagGeom.scene3D, 'Diagonalization 3D')
  assert.equal(diagGeom.isRealDiagonalizable, true)

  const qfGeom = buildQuadratic3DGeometry(computeQuadraticForm(mat3), DEFAULT_CAMERA_3D)
  assertValid3DSceneContract(qfGeom.scene3D, 'Quadratic Forms 3D')
})

test('3D scene builders and math modules handle degenerate, singular, complex, and 4x4 inputs safely', () => {
  const zero3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  const diagZero = buildDiagonalization3DGeometry(
    zero3,
    computeDiagonalization(zero3),
    DEFAULT_CAMERA_3D
  )
  assertValid3DSceneContract(diagZero.scene3D, 'Diagonalization 3D zero')

  const complex3 = [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 2],
  ]
  const diagComplex = buildDiagonalization3DGeometry(
    complex3,
    computeDiagonalization(complex3),
    DEFAULT_CAMERA_3D
  )
  assertValid3DSceneContract(diagComplex.scene3D, 'Diagonalization 3D complex-only')
  assert.equal(diagComplex.isRealDiagonalizable, false)
  assert.equal(diagComplex.eigenBasis.length, 0)

  const mat4 = Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 4 }, (__, c) => (r === c ? 1 : 0))
  )
  assert.equal(computeEigenDecomposition(mat4).status, 'unsupported')
  assert.equal(computeDiagonalization(mat4).status, 'unsupported')
  assert.equal(computeQuadraticForm(mat4).status, 'unsupported')
})

test('studioReducer registers all 6 modules and preserves shared 3x3 matrix across rapid cycling & mode switches', () => {
  assert.equal(MODULE_DEFINITIONS.length, 6)

  let state = initialStudioState
  state = studioReducer(state, { type: 'ENTER_WORKSPACE_WITH_SIZE', rows: 3, cols: 3 })
  state = studioReducer(state, { type: 'UPDATE_MATRIX_CELL', row: 1, col: 2, rawValue: '7' })

  const sequence = [
    'determinants',
    'rank',
    'eigen',
    'diagonalization',
    'quadraticForms',
    'toolkit',
    'diagonalization',
    'eigen',
    'determinants',
  ]

  for (const modId of sequence) {
    state = studioReducer(state, { type: 'SET_MODULE', moduleId: modId })
    state = studioReducer(state, { type: 'SET_MODE', mode: 'visualize' })
    assert.equal(state.activeModule, modId)
    assert.equal(state.mode, 'visualize')
    assert.equal(state.matrix[1][2], 7)

    state = studioReducer(state, { type: 'SET_MODE', mode: 'math' })
    assert.equal(state.mode, 'math')
    assert.equal(state.matrix[1][2], 7)
  }
})

// NOTE: Verifies the pure errorBoundaryState transition helpers in Node.
// Full React component mounting & DOM ErrorBoundary crash lifecycle are not executed here
// because this suite runs directly on Node.js without JSDOM / React Testing Library.
test('errorBoundaryState captures errors cleanly and recovers via Retry transition', () => {
  let state = createErrorBoundaryState()
  assert.equal(state.hasError, false)
  assert.equal(state.retryCounter, 0)

  state = { ...state, ...deriveErrorStateFromError(new Error('Synthetic 3D fault')) }
  assert.equal(state.hasError, true)

  state = retryErrorBoundaryState(state)
  assert.equal(state.hasError, false)
  assert.equal(state.retryCounter, 1)
})

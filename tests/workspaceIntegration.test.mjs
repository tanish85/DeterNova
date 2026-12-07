import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { computeDeterminant } from '../src/math/determinant.js'
import { getInvalidCells } from '../src/math/matrixUtils.js'
import { MODULE_DEFINITIONS } from '../src/state/studioConfig.js'
import { initialStudioState, studioReducer } from '../src/state/studioReducer.js'

describe('Workspace State & Determinants Module Integration', () => {
  it('registers determinants module with square-matrix requirement', () => {
    const detDef = MODULE_DEFINITIONS.find((m) => m.id === 'determinants')
    assert.ok(detDef)
    assert.equal(detDef.requiresSquare, true)
  })

  it('updates computable determinant on cell edit and blocks stale values on invalid drafts', () => {
    let state = studioReducer(initialStudioState, {
      type: 'ENTER_WORKSPACE_WITH_SIZE',
      rows: 2,
      cols: 2,
      preset: '2x2',
    })

    state = studioReducer(state, {
      type: 'UPDATE_MATRIX_CELL',
      row: 0,
      col: 0,
      rawValue: '5',
    })
    assert.equal(getInvalidCells(state.cellErrors, state.draftMatrix).length, 0)
    assert.equal(computeDeterminant(state.matrix).value, 5)

    // Invalid draft blocks computation (mirrors StudioContext computableMatrix = null)
    state = studioReducer(state, {
      type: 'UPDATE_MATRIX_CELL',
      row: 0,
      col: 1,
      rawValue: '',
    })
    assert.equal(getInvalidCells(state.cellErrors, state.draftMatrix).length, 1)

    // Resolving draft restores computable matrix
    state = studioReducer(state, {
      type: 'UPDATE_MATRIX_CELL',
      row: 0,
      col: 1,
      rawValue: '2',
    })
    assert.equal(getInvalidCells(state.cellErrors, state.draftMatrix).length, 0)
    assert.equal(computeDeterminant(state.matrix).value, 5)
  })

  it('preserves matrix across module switches and mode toggles and gates rectangular matrices', () => {
    let state = studioReducer(initialStudioState, {
      type: 'ENTER_WORKSPACE_WITH_SIZE',
      rows: 3,
      cols: 3,
      preset: '3x3',
    })

    state = studioReducer(state, {
      type: 'UPDATE_MATRIX_CELL',
      row: 1,
      col: 1,
      rawValue: '-3',
    })
    const editedSnapshot = structuredClone(state.matrix)

    // Switch modules and modes -> matrix stays identical
    state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'rank' })
    state = studioReducer(state, { type: 'SET_MODE', mode: 'math' })
    state = studioReducer(state, { type: 'SET_MODULE', moduleId: 'determinants' })
    assert.deepEqual(state.matrix, editedSnapshot)

    // Resize to rectangular 2x3 -> determinant engine returns applicable: false while preserving overlapping entries
    state = studioReducer(state, { type: 'RESIZE_MATRIX', rows: 2, cols: 3 })
    assert.equal(state.mode, 'math')
    assert.equal(state.matrix[1][1], -3)
    assert.equal(computeDeterminant(state.matrix).applicable, false)
  })
})

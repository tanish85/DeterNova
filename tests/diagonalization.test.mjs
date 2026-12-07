import assert from 'node:assert/strict'
import test from 'node:test'
import { computeDiagonalization } from '../src/math/diagonalization.js'
import { generateDiagonalizationSteps } from '../src/math/diagonalizationSteps.js'

test('computeDiagonalization handles identity and zero matrices cleanly', () => {
  const id3 = computeDiagonalization([
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ])
  assert.equal(id3.isDiagonalizableOverR, true)
  assert.equal(id3.diagonalizationType, 'real')
  assert.ok(id3.reconstructionRelError <= 1e-11)

  const zero2 = computeDiagonalization([
    [0, 0],
    [0, 0],
  ])
  assert.equal(zero2.isDiagonalizableOverR, true)
  assert.equal(zero2.reconstructionRelError, 0)
})

test('computeDiagonalization verifies distinct real, repeated independent, and singular diagonalizable matrices', () => {
  const distinct3 = computeDiagonalization([
    [2, 1, 0],
    [1, 2, 0],
    [0, 0, 5],
  ])
  assert.equal(distinct3.isDiagonalizableOverR, true)
  assert.ok(distinct3.reconstructionRelError <= 1e-10)

  // Symmetric repeated eigenvalues with full independent basis
  const repeatedSym = computeDiagonalization([
    [5, 0, 0],
    [0, 2, 1],
    [0, 1, 2],
  ])
  assert.equal(repeatedSym.isDiagonalizableOverR, true)
  assert.ok(repeatedSym.reconstructionRelError <= 1e-10)

  // Singular diagonalizable matrix (rank 1)
  const singularDiag = computeDiagonalization([
    [1, 2, 3],
    [1, 2, 3],
    [1, 2, 3],
  ])
  assert.equal(singularDiag.isDiagonalizableOverR, true)
  assert.ok(singularDiag.reconstructionRelError <= 1e-10)
})

test('computeDiagonalization rejects defective Jordan blocks honestly without fabricating P', () => {
  const jordan2 = computeDiagonalization([
    [1, 1],
    [0, 1],
  ])
  assert.equal(jordan2.diagonalizationType, 'not-diagonalizable')
  assert.equal(jordan2.isDiagonalizableOverR, false)
  assert.equal(jordan2.isDiagonalizableOverC, false)
  assert.equal(jordan2.matrixP, null)
  assert.equal(jordan2.matrixPInverse, null)

  const jordan3 = computeDiagonalization([
    [2, 1, 0],
    [0, 2, 1],
    [0, 0, 2],
  ])
  assert.equal(jordan3.diagonalizationType, 'not-diagonalizable')
  assert.equal(jordan3.matrixP, null)
})

test('computeDiagonalization distinguishes complex-only diagonalization from real diagonalization', () => {
  const rot2 = computeDiagonalization([
    [0, -1],
    [1, 0],
  ])
  assert.equal(rot2.isDiagonalizableOverR, false)
  assert.equal(rot2.isDiagonalizableOverC, true)
  assert.equal(rot2.diagonalizationType, 'complex-only')
  assert.ok(rot2.matrixP !== null && rot2.matrixD !== null && rot2.matrixPInverse !== null)
  assert.ok(rot2.reconstructionRelError <= 1e-11)
  assert.ok(rot2.maxImaginaryLeak <= 1e-11)
})

test('computeDiagonalization handles numerical edge cases, unsupported dimensions, invalid inputs, and step derivation', () => {
  const extreme = computeDiagonalization([
    [1e200, 0],
    [0, 2e200],
  ])
  assert.equal(extreme.isDiagonalizableOverR, true)
  assert.ok(extreme.reconstructionRelError <= 1e-11)

  const tiny = computeDiagonalization([
    [1e-200, 0],
    [0, 3e-200],
  ])
  assert.equal(tiny.isDiagonalizableOverR, true)
  assert.ok(tiny.reconstructionRelError <= 1e-11)

  const unsup4 = computeDiagonalization(
    Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 4 }, (__, c) => (r === c ? 1 : 0))
    )
  )
  assert.equal(unsup4.status, 'unsupported')

  const invalid = computeDiagonalization([
    [1, Infinity],
    [0, 1],
  ])
  assert.equal(invalid.status, 'invalid')

  const sample = [
    [3, 1],
    [0, 2],
  ]
  const snapshot = JSON.stringify(sample)
  const diag = computeDiagonalization(sample)
  const steps = generateDiagonalizationSteps(diag)
  assert.equal(JSON.stringify(sample), snapshot)
  assert.equal(steps.totalSteps, 11)
  assert.ok(steps.steps.every((s) => !s.expression.includes('NaN')))
})

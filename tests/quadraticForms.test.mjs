import assert from 'node:assert/strict'
import test from 'node:test'
import { computeQuadraticForm } from '../src/math/quadraticForms.js'
import { generateQuadraticFormSteps } from '../src/math/quadraticFormSteps.js'

function evalQuad(A, x) {
  let sum = 0
  for (let i = 0; i < A.length; i += 1) {
    for (let j = 0; j < A.length; j += 1) {
      sum += x[i] * A[i][j] * x[j]
    }
  }
  return sum
}

test('computeQuadraticForm classifies all definiteness categories accurately in 2D and 3D', () => {
  const posDef2 = computeQuadraticForm([
    [3, 1],
    [1, 3],
  ])
  assert.equal(posDef2.classification, 'positive-definite')
  assert.equal(posDef2.signature, '(2, 0, 0)')

  // Negative definite in 2D has det > 0 — must never misclassify from det alone!
  const negDef2 = computeQuadraticForm([
    [-4, 1],
    [1, -4],
  ])
  assert.equal(negDef2.classification, 'negative-definite')
  assert.equal(negDef2.signature, '(0, 2, 0)')

  const posSemi2 = computeQuadraticForm([
    [2, 2],
    [2, 2],
  ])
  assert.equal(posSemi2.classification, 'positive-semidefinite')
  assert.equal(posSemi2.signature, '(1, 0, 1)')

  const negSemi3 = computeQuadraticForm([
    [-1, -1, 0],
    [-1, -1, 0],
    [0, 0, -3],
  ])
  assert.equal(negSemi3.classification, 'negative-semidefinite')
  assert.equal(negSemi3.signature, '(0, 2, 1)')

  const indef3 = computeQuadraticForm([
    [2, 0, 0],
    [0, 1, 0],
    [0, 0, -3],
  ])
  assert.equal(indef3.classification, 'indefinite')
  assert.equal(indef3.signature, '(2, 1, 0)')

  const zero3 = computeQuadraticForm([
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ])
  assert.equal(zero3.classification, 'zero-form')
  assert.equal(zero3.signature, '(0, 0, 3)')
})

test('computeQuadraticForm symmetrizes nonsymmetric matrices identically and builds orthonormal P for repeated eigenvalues', () => {
  const nonsym = [
    [2, 5],
    [-1, 4],
  ]
  const qf = computeQuadraticForm(nonsym)
  assert.equal(qf.isOriginallySymmetric, false)
  assert.deepEqual(qf.symmetricMatrix, [
    [2, 2],
    [2, 4],
  ])

  // Verify xᵀAx === xᵀA_sx numerically
  const probe = [1.5, -2.25]
  assert.ok(
    Math.abs(evalQuad(nonsym, probe) - evalQuad(qf.symmetricMatrix, probe)) <= 1e-12
  )

  // Repeated eigenvalues in 3D: Gram-Schmidt must produce strictly orthonormal P
  const repeated3 = computeQuadraticForm([
    [3, 0, 0],
    [0, 2, 1],
    [0, 1, 2],
  ])
  assert.equal(repeated3.classification, 'positive-definite')
  assert.ok(repeated3.orthogonalityError <= 1e-11)
  assert.ok(repeated3.diagonalizationRelError <= 1e-11)
})

test('computeQuadraticForm handles near-zero eigenvalues honestly with uncertainty diagnostics', () => {
  // Exact small diagonal preserves strictly positive classification + surfaces near-zero note
  const smallDiag = computeQuadraticForm([
    [1, 0],
    [0, 1e-16],
  ])
  assert.equal(smallDiag.classification, 'positive-definite')
  assert.equal(smallDiag.reliabilityStatus, 'uncertain')

  // Cancellation rank-1 matrix classifies semidefinite + surfaces uncertainty
  const cancelSemi = computeQuadraticForm([
    [1, 1],
    [1, 1 + 1e-15],
  ])
  assert.equal(cancelSemi.classification, 'positive-semidefinite')
  assert.equal(cancelSemi.reliabilityStatus, 'uncertain')

  const steps = generateQuadraticFormSteps(smallDiag)
  assert.equal(steps.totalSteps, 12)
  assert.ok(steps.steps.every((s) => !s.expression.includes('NaN')))
})

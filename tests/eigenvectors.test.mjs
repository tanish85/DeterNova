import assert from 'node:assert/strict'
import test from 'node:test'
import { cVecNorm } from '../src/math/complexMath.js'
import { computeEigenDecomposition } from '../src/math/eigenvectors.js'
import { generateEigenDerivationSteps } from '../src/math/eigenvalueSteps.js'

function assertAllResidualsSmall(decomposition, maxTol = 1e-9) {
  assert.equal(decomposition.status, 'ok')
  assert.ok(decomposition.eigenspaces.length > 0)
  for (const sp of decomposition.eigenspaces) {
    assert.ok(sp.vectors.length > 0, 'Eigenspace should contain at least one basis vector')
    for (const vItem of sp.vectors) {
      assert.ok(
        Math.abs(cVecNorm(vItem.vector) - 1) <= 1e-9,
        'Eigenvector must be unit-normalized'
      )
      assert.ok(
        vItem.relResidual <= maxTol,
        `Relative residual ${vItem.relResidual} exceeded ${maxTol}`
      )
    }
  }
}

test('computeEigenDecomposition computes multiplicities and residuals for identity, zero, and diagonalizable matrices', () => {
  const id3 = computeEigenDecomposition([
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ])
  assert.equal(id3.eigenspaces.length, 1)
  assert.equal(id3.eigenspaces[0].algebraicMultiplicity, 3)
  assert.equal(id3.eigenspaces[0].geometricMultiplicity, 3)
  assert.equal(id3.isDiagonalizable, true)
  assert.equal(id3.isDefective, false)
  assertAllResidualsSmall(id3)

  const zero3 = computeEigenDecomposition([
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ])
  assert.equal(zero3.eigenspaces.length, 1)
  assert.equal(zero3.eigenspaces[0].eigenvalue.re, 0)
  assert.equal(zero3.eigenspaces[0].algebraicMultiplicity, 3)
  assert.equal(zero3.eigenspaces[0].geometricMultiplicity, 3)
  assertAllResidualsSmall(zero3)

  // Symmetric 2x2: [[2, 1], [1, 2]] -> λ=3 (v ~ [1,1]), λ=1 (v ~ [1,-1])
  const sym2 = computeEigenDecomposition([
    [2, 1],
    [1, 2],
  ])
  assert.equal(sym2.eigenspaces.length, 2)
  assert.equal(sym2.isDiagonalizable, true)
  assertAllResidualsSmall(sym2)

  // Singular 3x3 with rank 1 -> λ=6 (m_g=1), λ=0 (m_a=2, m_g=2)
  const singularRank1 = computeEigenDecomposition([
    [1, 2, 3],
    [1, 2, 3],
    [1, 2, 3],
  ])
  assert.equal(singularRank1.eigenspaces.length, 2)
  assert.equal(singularRank1.eigenspaces[0].eigenvalue.re, 6)
  assert.equal(singularRank1.eigenspaces[0].geometricMultiplicity, 1)
  assert.equal(singularRank1.eigenspaces[1].eigenvalue.re, 0)
  assert.equal(singularRank1.eigenspaces[1].algebraicMultiplicity, 2)
  assert.equal(singularRank1.eigenspaces[1].geometricMultiplicity, 2)
  assert.equal(singularRank1.isDiagonalizable, true)
  assertAllResidualsSmall(singularRank1)
})

test('computeEigenDecomposition accurately identifies defective Jordan blocks (2x2 and 3x3)', () => {
  const jordan2 = computeEigenDecomposition([
    [1, 1],
    [0, 1],
  ])
  assert.equal(jordan2.eigenspaces.length, 1)
  assert.equal(jordan2.eigenspaces[0].algebraicMultiplicity, 2)
  assert.equal(jordan2.eigenspaces[0].geometricMultiplicity, 1)
  assert.equal(jordan2.eigenspaces[0].isDefective, true)
  assert.equal(jordan2.isDefective, true)
  assert.equal(jordan2.isDiagonalizable, false)
  assertAllResidualsSmall(jordan2)

  const jordan3 = computeEigenDecomposition([
    [2, 1, 0],
    [0, 2, 1],
    [0, 0, 2],
  ])
  assert.equal(jordan3.eigenspaces.length, 1)
  assert.equal(jordan3.eigenspaces[0].algebraicMultiplicity, 3)
  assert.equal(jordan3.eigenspaces[0].geometricMultiplicity, 1)
  assert.equal(jordan3.isDefective, true)
  assert.equal(jordan3.isDiagonalizable, false)
  assertAllResidualsSmall(jordan3)
})

test('computeEigenDecomposition computes complex conjugate eigenvectors with verified residuals', () => {
  const rot2 = computeEigenDecomposition([
    [0, -1],
    [1, 0],
  ])
  assert.equal(rot2.hasComplexEigenvalues, true)
  assert.equal(rot2.eigenspaces.length, 2)
  assert.equal(rot2.eigenspaces[0].isReal, false)
  assert.equal(rot2.eigenspaces[0].geometricMultiplicity, 1)
  assert.ok(Math.abs(rot2.eigenspaces[0].vectors[0].vector[1].im) > 0.5)
  assertAllResidualsSmall(rot2)

  // Dense 3x3 with complex pair (1 ± i) and real λ = 2
  const complex3 = computeEigenDecomposition([
    [0, 1, 0],
    [0, 0, 1],
    [4, -6, 4],
  ])
  assert.equal(complex3.eigenspaces.length, 3)
  assertAllResidualsSmall(complex3, 1e-8)
})

test('computeEigenDecomposition handles close distinct eigenvalues with separate 1D eigenspaces', () => {
  const close = computeEigenDecomposition([
    [1, 0, 0],
    [0, 1.0000000001, 0],
    [0, 0, 2],
  ])
  assert.equal(close.eigenspaces.length, 3)
  for (const sp of close.eigenspaces) {
    assert.equal(sp.algebraicMultiplicity, 1)
    assert.equal(sp.geometricMultiplicity, 1)
  }
  assert.equal(close.isDiagonalizable, true)
  assertAllResidualsSmall(close, 1e-10)
})

test('generateEigenDerivationSteps reflects actual matrix computation and preserves input immutability', () => {
  const input = [
    [2, 1],
    [0, 1],
  ]
  const snapshot = JSON.stringify(input)

  const decomp = computeEigenDecomposition(input)
  const deriv = generateEigenDerivationSteps(decomp)

  assert.equal(JSON.stringify(input), snapshot)
  assert.ok(deriv.steps.length >= 12)
  assert.ok(deriv.polynomialText.includes('λ²'))

  for (let i = 0; i < deriv.steps.length; i += 1) {
    const step = deriv.steps[i]
    assert.equal(step.stepNumber, i + 1)
    assert.ok(!step.expression.includes('NaN'))
    assert.ok(!step.expression.includes('Infinity'))
    assert.ok(step.title.length > 0)
    assert.ok(step.explanation.length > 0)
  }
})

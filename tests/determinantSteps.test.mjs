import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { computeDeterminant } from '../src/math/determinant.js'
import {
  generateDeterminantSteps,
  getAvailableDerivationMethods,
  getDefaultDerivationMethod,
} from '../src/math/determinantSteps.js'

function assertNoNanOrInfinity(derivation) {
  for (const step of derivation.steps) {
    const fields = [
      step.title,
      step.badge,
      step.formula,
      step.explanation,
      step.matrixLabel,
    ]
    for (const field of fields) {
      if (typeof field === 'string') {
        assert.equal(
          /\bNaN\b|\bInfinity\b/.test(field),
          false,
          `Unexpected NaN/Infinity in text: "${field}"`
        )
      }
    }
    if (Array.isArray(step.matrixDisplay)) {
      for (const row of step.matrixDisplay) {
        for (const cell of row) {
          assert.equal(
            /\bNaN\b|\bInfinity\b/.test(String(cell)),
            false,
            `Unexpected NaN/Infinity in cell: "${cell}"`
          )
        }
      }
    }
  }
}

describe('Determinant Derivation Generator (src/math/determinantSteps.js)', () => {
  it('exposes size-appropriate available and default derivation methods', () => {
    assert.deepEqual(
      getAvailableDerivationMethods(1).map((m) => m.id),
      ['direct']
    )
    assert.equal(getDefaultDerivationMethod(2), 'direct')
    assert.equal(getDefaultDerivationMethod(3), 'cofactor')
    assert.equal(getDefaultDerivationMethod(4), 'lu')
  })

  it('produces complete derivations for 1x1..5x5 and shares LU results', () => {
    const m3 = [
      [2, 0, -1],
      [4, 3, 2],
      [-1, 5, 1],
    ]
    const r3 = computeDeterminant(m3)
    const dCof = generateDeterminantSteps(m3, r3, 'cofactor')
    const dLU = generateDeterminantSteps(m3, r3, 'lu')

    assert.equal(dCof.isComplete, true)
    assert.equal(dCof.cofactorSum, -37)
    assert.equal(dCof.summaryValue, r3.value)
    assert.strictEqual(dLU.lu, r3.lu)
    assert.equal(dLU.isComplete, true)
    assertNoNanOrInfinity(dCof)
    assertNoNanOrInfinity(dLU)

    const m5 = [
      [2, 0, 1, 0, -1],
      [1, 3, 0, 2, 0],
      [0, -1, 2, 1, 3],
      [3, 0, 0, -2, 1],
      [1, 2, -1, 0, 4],
    ]
    const r5 = computeDeterminant(m5)
    const d5Cof = generateDeterminantSteps(m5, r5, 'cofactor')
    assert.equal(d5Cof.isComplete, true)
    assert.equal(d5Cof.summaryValue, r5.value)
    assertNoNanOrInfinity(d5Cof)
  })

  it('handles singular, near-singular, underflow, overflow, and LU failure honestly', () => {
    const mSing = [
      [1, 2],
      [2, 4],
    ]
    const dSing = generateDeterminantSteps(mSing, computeDeterminant(mSing), 'lu')
    assert.ok(dSing.steps.some((s) => s.badge === 'Zero Detected'))
    assertNoNanOrInfinity(dSing)

    const mNear = [
      [0.1, 0.3],
      [0.3, 0.9],
    ]
    const dNear = generateDeterminantSteps(mNear, computeDeterminant(mNear), 'direct')
    assert.match(dNear.steps.at(-1).explanation, /undetermined/i)
    assertNoNanOrInfinity(dNear)

    const mFail = [
      [1, 1e308],
      [1, -1e308],
    ]
    const dFail = generateDeterminantSteps(mFail, computeDeterminant(mFail), 'lu')
    assert.equal(dFail.isComplete, false)
    assert.equal(dFail.numericalFailure, true)
    assert.ok(!dFail.steps.some((s) => s.id === 'lu-final-product'))
    assertNoNanOrInfinity(dFail)

    const mOver2 = [
      [1e200, 2e200],
      [3e200, 4e200],
    ]
    const dOver2 = generateDeterminantSteps(mOver2, computeDeterminant(mOver2), 'direct')
    assert.equal(dOver2.usedFallback, 'lu')
    assert.equal(dOver2.isComplete, true)
    assertNoNanOrInfinity(dOver2)
  })

  it('flags minor failure and rounding discrepancy without hiding canonical result', () => {
    const mMinorFail = [
      [1, 0, 0],
      [0, 1, 1e308],
      [0, 1, -1e308],
    ]
    const dFail = generateDeterminantSteps(
      mMinorFail,
      computeDeterminant(mMinorFail),
      'cofactor'
    )
    assert.equal(dFail.isComplete, false)
    assert.equal(dFail.numericalFailure, true)
    assertNoNanOrInfinity(dFail)

    const diag3 = [
      [1, 0, 0],
      [0, 2, 0],
      [0, 0, 3],
    ]
    const canonical = computeDeterminant(diag3)
    const dDiscrepancy = generateDeterminantSteps(diag3, canonical, 'cofactor', {
      minorEvaluator: (minor) => {
        const base = computeDeterminant(minor)
        return { ...base, value: base.value + 1e-6 }
      },
    })
    assert.equal(dDiscrepancy.hasDiscrepancy, true)
    assert.equal(dDiscrepancy.summaryValue, 6)
    assertNoNanOrInfinity(dDiscrepancy)
  })
})

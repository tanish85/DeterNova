import assert from 'node:assert/strict'
import test from 'node:test'
import { computeMatrixRank } from '../src/math/matrixRank.js'
import { generateRowReductionSteps } from '../src/math/rowReductionSteps.js'

test('computeMatrixRank satisfies Rank-Nullity identity and structural flags', () => {
  const samples = [
    { m: [[7]], rank: 1, full: true, fullRow: true, fullCol: true },
    { m: [[0]], rank: 0, full: false, fullRow: false, fullCol: false },
    {
      m: [
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ],
      rank: 2,
      full: false,
      fullRow: false,
      fullCol: false,
    },
    {
      m: [
        [1, 0, 2, 1],
        [0, 1, -1, 3],
      ],
      rank: 2,
      full: true,
      fullRow: true,
      fullCol: false,
    },
    {
      m: [
        [1, 0],
        [0, 1],
        [2, 3],
        [-1, 4],
      ],
      rank: 2,
      full: true,
      fullRow: false,
      fullCol: true,
    },
  ]

  for (const sample of samples) {
    const res = computeMatrixRank(sample.m)
    assert.equal(res.rank, sample.rank)
    assert.equal(res.nullity, res.cols - sample.rank)
    assert.equal(res.rank + res.nullity, res.cols)
    assert.equal(res.isFullRank, sample.full)
    assert.equal(res.isFullRowRank, sample.fullRow)
    assert.equal(res.isFullColumnRank, sample.fullCol)
    assert.equal(
      res.pivotColumns.length + res.freeColumns.length,
      res.cols
    )
  }
})

test('computeMatrixRank accurately tracks independentOriginalRows across row swaps', () => {
  // Rows 0 and 1 are dependent multiples; Row 2 brings the second independent direction!
  const mat = [
    [0, 1],
    [0, 2],
    [1, 0],
  ]
  const res = computeMatrixRank(mat)
  assert.equal(res.rank, 2)
  assert.deepEqual([...res.independentOriginalRows].sort(), [1, 2])
  assert.deepEqual(res.independentOriginalColumns, [0, 1])
})

test('computeMatrixRank surfaces uncertainty for cancellation and tolerance zeroing without crashing', () => {
  const nearDep = computeMatrixRank([
    [1, 2],
    [2, 4 + 1e-12],
  ])
  assert.equal(nearDep.rank, 2)
  assert.equal(nearDep.reliabilityStatus, 'uncertain')
  assert.ok(nearDep.reliabilityNotes.length > 0)

  const tolZero = computeMatrixRank([
    [1, 1],
    [1, 1 + 1e-15],
  ])
  assert.equal(tolZero.rank, 1)
  assert.equal(tolZero.reliabilityStatus, 'uncertain')
})

test('computeMatrixRank reports numerical-failure status on intermediate overflow', () => {
  const refOverflow = computeMatrixRank([
    [1e300, 1e308],
    [1e300, -1e308],
  ])
  assert.equal(refOverflow.numericalFailure, true)
  assert.equal(refOverflow.reliabilityStatus, 'numerical-failure')
})

test('generateRowReductionSteps produces valid REF & RREF step sequences matching final matrices', () => {
  const mat = [
    [0, 2, 4],
    [1, 3, 5],
    [2, 8, 14],
  ]
  const rankResult = computeMatrixRank(mat)

  for (const mode of ['ref', 'rref']) {
    const derivation = generateRowReductionSteps(rankResult, mode)
    assert.equal(derivation.mode, mode)
    assert.ok(derivation.steps.length > 0)

    for (let i = 0; i < derivation.steps.length; i += 1) {
      const step = derivation.steps[i]
      assert.equal(step.stepNumber, i + 1)
      assert.ok(typeof step.notation === 'string' && step.notation.length > 0)
      assert.ok(!step.notation.includes('NaN'))
      assert.ok(!step.notation.includes('Infinity'))
      assert.ok(typeof step.explanation === 'string' && step.explanation.length > 0)

      if (i > 0) {
        assert.deepEqual(step.beforeMatrix, derivation.steps[i - 1].afterMatrix)
      }

      for (const hl of step.highlightCells) {
        assert.ok(hl.row >= 0 && hl.row < rankResult.rows)
        assert.ok(hl.col >= 0 && hl.col < rankResult.cols)
      }
    }

    const lastStep = derivation.steps[derivation.steps.length - 1]
    assert.deepEqual(lastStep.afterMatrix, derivation.finalMatrix)
  }
})

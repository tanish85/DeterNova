import { useMemo, useState } from 'react'
import { MatrixBracketView } from '../../components/common/MatrixBracketView.jsx'
import {
  generateDeterminantSteps,
  getAvailableDerivationMethods,
  getDefaultDerivationMethod,
} from '../../math/determinantSteps.js'
import { formatMathNumber } from '../../math/numberFormat.js'
import './DeterminantsMath.css'

const EDUCATIONAL_RULES = [
  {
    title: 'Geometric Meaning',
    body: 'det(A) measures signed area (2D) or volume (3D) scaling. The sign encodes orientation, while |det(A)| is the unsigned geometric scale.',
  },
  {
    title: 'Row Swap (Rᵢ ↔ Rⱼ)',
    body: 'Swapping any two rows multiplies the determinant by −1. An odd number of swaps flips orientation; an even number preserves it.',
  },
  {
    title: 'Row Scaling (k·Rᵢ)',
    body: 'Multiplying a single row by scalar k multiplies det(A) by k. Scaling an entire n×n matrix by k multiplies det(A) by kⁿ.',
  },
  {
    title: 'Row Replacement (Rᵢ + c·Rⱼ)',
    body: 'Adding a scalar multiple of one row to another leaves det(A) unchanged, making Gaussian elimination ideal for computing determinants.',
  },
  {
    title: 'LU Relationship',
    body: 'After reduction to upper-triangular U via row swaps and replacements, det(A) equals (−1)ˢ multiplied by the product of the diagonal pivots.',
  },
  {
    title: 'Singular vs. Near-Singular',
    body: 'A zero determinant in IEEE-754 arithmetic indicates singularity within finite precision, while near-singular flags heavy cancellation where invertibility is undetermined.',
  },
]

function formatPrimaryDeterminant(detResult) {
  if (!detResult || detResult.numericalFailure) {
    return 'Undetermined'
  }
  if (
    detResult.determinantRangeStatus === 'underflow' ||
    detResult.determinantRangeStatus === 'overflow'
  ) {
    const signStr = (detResult.determinantSign ?? 1) < 0 ? '−' : '+'
    if (typeof detResult.log10Abs === 'number' && Number.isFinite(detResult.log10Abs)) {
      return `≈ ${signStr}10^(${formatMathNumber(detResult.log10Abs, 6)})`
    }
    return `Out of Range (${detResult.determinantRangeStatus})`
  }
  return formatMathNumber(detResult.value)
}

function getClassificationBadges(detResult) {
  const statusMap = {
    'non-singular': { label: 'Non-Singular', tone: 'positive' },
    singular: { label: 'Zero Detected (Singular)', tone: 'negative' },
    'near-singular': { label: 'Near-Singular (Uncertain)', tone: 'warning' },
    'numerical-overflow': { label: 'Numerical Failure', tone: 'negative' },
  }

  const singularityBadge =
    statusMap[detResult.singularityStatus] || { label: 'Unknown', tone: 'neutral' }

  const rangeMap = {
    'in-range': { label: 'Scalar In Range', tone: 'cyan' },
    underflow: { label: 'Scalar Underflow', tone: 'warning' },
    overflow: { label: 'Scalar Overflow', tone: 'warning' },
    'intermediate-overflow': { label: 'Intermediate Overflow', tone: 'negative' },
  }

  const rangeBadge =
    rangeMap[detResult.determinantRangeStatus] || { label: 'Range Unknown', tone: 'neutral' }

  return { singularityBadge, rangeBadge }
}

function getInvertibilityText(detResult) {
  if (detResult.mathematicalInvertibility === 'invertible') {
    return 'Invertible (FP Conditioned)'
  }
  if (detResult.mathematicalInvertibility === 'zero-detected-floating-point') {
    return 'Non-Invertible (FP Zero)'
  }
  return 'Undetermined (Uncertain)'
}

function getMethodLimitationNote(n, activeMethod) {
  if (n === 1) {
    return 'For 1×1 matrices, the determinant is directly the single entry; LU elimination and cofactor expansion are unnecessary.'
  }
  if (n >= 4 && activeMethod === 'cofactor') {
    return `Expanding a ${n}×${n} matrix recursively across all minors would require ${n}! terms; DeterNova expands the sparsest line cleanly and evaluates each ${n - 1}×${n - 1} minor via the shared engine.`
  }
  return null
}

export function DeterminantsMath({ matrix, dimensions, detResult }) {
  const n = dimensions.rows
  const availableMethods = useMemo(
    () => getAvailableDerivationMethods(n),
    [n]
  )
  const defaultMethod = useMemo(() => getDefaultDerivationMethod(n), [n])

  const [requestedMethod, setRequestedMethod] = useState(defaultMethod)
  const [collapsedStepIds, setCollapsedStepIds] = useState({})
  const [showGuide, setShowGuide] = useState(true)

  const activeMethod = availableMethods.some((m) => m.id === requestedMethod)
    ? requestedMethod
    : defaultMethod

  const derivation = useMemo(
    () => generateDeterminantSteps(matrix, detResult, activeMethod),
    [matrix, detResult, activeMethod]
  )

  const { singularityBadge, rangeBadge } = getClassificationBadges(detResult)
  const scalarDisplay = formatPrimaryDeterminant(detResult)
  const methodNote = getMethodLimitationNote(n, activeMethod)

  const scalarToneClass = detResult.numericalFailure
    ? 'dn-det-hero__scalar--negative'
    : detResult.isNearSingular || detResult.determinantRangeStatus !== 'in-range'
      ? 'dn-det-hero__scalar--warning'
      : detResult.isSingular
        ? 'dn-det-hero__scalar--muted'
        : ''

  const toggleStep = (stepId) => {
    setCollapsedStepIds((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }))
  }

  const expandAll = () => setCollapsedStepIds({})
  const collapseAll = () => {
    const next = {}
    derivation.steps.forEach((s) => {
      next[s.id] = true
    })
    setCollapsedStepIds(next)
  }

  return (
    <div className="dn-det-math">
      {/* A. Result Overview */}
      <section className="dn-det-hero" aria-label="Determinant result summary">
        <div className="dn-det-hero__top">
          <div className="dn-det-hero__value-block">
            <span className="dn-det-hero__eyebrow">
              Determinant Result · {n}×{n} Square Matrix
            </span>
            <div className={`dn-det-hero__scalar ${scalarToneClass}`}>
              det(A) = {scalarDisplay}
            </div>
          </div>

          <div className="dn-det-hero__badges">
            <span className={`dn-det-pill dn-det-pill--${singularityBadge.tone}`}>
              {singularityBadge.label}
            </span>
            <span className={`dn-det-pill dn-det-pill--${rangeBadge.tone}`}>
              {rangeBadge.label}
            </span>
            <span className="dn-det-pill dn-det-pill--violet">
              {detResult.method}
            </span>
          </div>
        </div>

        <div className="dn-det-telemetry-grid">
          <div className="dn-det-telemetry-cell">
            <span className="dn-det-telemetry-cell__label">Dimensions</span>
            <span className="dn-det-telemetry-cell__value">
              {n} × {n}
            </span>
          </div>

          <div className="dn-det-telemetry-cell">
            <span className="dn-det-telemetry-cell__label">Invertibility</span>
            <span className="dn-det-telemetry-cell__value">
              {getInvertibilityText(detResult)}
            </span>
          </div>

          <div className="dn-det-telemetry-cell">
            <span className="dn-det-telemetry-cell__label">
              Numerical Reliability
            </span>
            <span className="dn-det-telemetry-cell__value">
              {detResult.isNumericallyReliable ? 'Reliable (IEEE-754)' : 'Uncertain / Out of Range'}
            </span>
          </div>

          <div className="dn-det-telemetry-cell">
            <span className="dn-det-telemetry-cell__label">
              Sign &amp; Magnitude
            </span>
            <span className="dn-det-telemetry-cell__value">
              {detResult.numericalFailure ||
              typeof detResult.log10Abs !== 'number'
                ? 'Undetermined'
                : detResult.determinantSign === 0
                  ? '0'
                  : Number.isFinite(detResult.log10Abs)
                    ? `${detResult.determinantSign > 0 ? '+' : '−'} · 10^(${formatMathNumber(detResult.log10Abs, 4)})`
                    : `${detResult.determinantSign > 0 ? '+' : '−'}`}
            </span>
          </div>
        </div>

        <p
          className={[
            'dn-det-note',
            detResult.numericalFailure
              ? 'dn-det-note--negative'
              : detResult.isNearSingular || detResult.determinantRangeStatus !== 'in-range'
                ? 'dn-det-note--warning'
                : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {detResult.singularityNote}
        </p>
      </section>

      {/* B. Method Selector & Expand/Collapse Controls */}
      <div className="dn-det-toolbar">
        <div className="dn-det-methods" role="tablist" aria-label="Derivation method">
          <span className="dn-det-methods__label">Method</span>
          {availableMethods.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={activeMethod === m.id}
              className={[
                'dn-det-method-btn',
                activeMethod === m.id ? 'is-active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setRequestedMethod(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="dn-det-step-controls">
          <button
            type="button"
            className="dn-det-action-link"
            onClick={expandAll}
          >
            Expand All
          </button>
          <button
            type="button"
            className="dn-det-action-link"
            onClick={collapseAll}
          >
            Collapse All
          </button>
        </div>
      </div>

      {methodNote && <div className="dn-det-note">{methodNote}</div>}

      {derivation.usedFallback === 'lu' && (
        <div className="dn-det-note dn-det-note--warning" role="status">
          Direct 2×2 scalar products exceeded IEEE-754 range; showing scaled LU
          row-reduction fallback instead of misleading direct arithmetic.
        </div>
      )}

      {!derivation.isComplete && (
        <div className="dn-det-note dn-det-note--negative" role="alert">
          <strong>Incomplete Derivation:</strong>{' '}
          {derivation.failureReason ||
            'A numerical failure prevented full step-by-step completion. Authoritative engine status is shown above.'}
        </div>
      )}

      {derivation.hasDiscrepancy && (
        <div className="dn-det-note dn-det-note--warning" role="status">
          <strong>Rounding Note:</strong> Cofactor accumulation (
          {formatMathNumber(derivation.cofactorSum)}) differs slightly from the
          canonical determinant ({formatMathNumber(detResult.value)}) due to
          IEEE-754 floating-point evaluation order; the canonical result remains
          authoritative.
        </div>
      )}

      {/* C. Step-by-Step Derivation Timeline */}
      <section
        className="dn-det-steps"
        aria-label="Step-by-step determinant derivation"
      >
        {derivation.steps.map((step, index) => {
          const isExpanded = !collapsedStepIds[step.id]
          const stepNumber = String(index + 1).padStart(2, '0')

          return (
            <article
              key={step.id}
              className={[
                'dn-det-step',
                isExpanded ? 'is-expanded' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <button
                type="button"
                className="dn-det-step__trigger"
                aria-expanded={isExpanded}
                onClick={() => toggleStep(step.id)}
              >
                <span className="dn-det-step__left">
                  <span className="dn-det-step__num">{stepNumber}</span>
                  <span className="dn-det-step__title">{step.title}</span>
                </span>

                <span className="dn-det-step__right">
                  {step.badge && (
                    <span className="dn-det-pill dn-det-pill--cyan">
                      {step.badge}
                    </span>
                  )}
                  <span className="dn-det-step__chevron" aria-hidden="true">
                    ▾
                  </span>
                </span>
              </button>

              {isExpanded && (
                <div className="dn-det-step__body">
                  {step.formula && (
                    <div className="dn-det-step__formula">{step.formula}</div>
                  )}

                  {step.explanation && (
                    <p className="dn-det-step__explanation">
                      {step.explanation}
                    </p>
                  )}

                  {Array.isArray(step.matrixDisplay) && (
                    <div className="dn-det-step__matrix">
                      <MatrixBracketView
                        matrix={step.matrixDisplay}
                        label={step.matrixLabel || 'A ='}
                        compact={n >= 5}
                        highlightCells={step.highlightCells}
                        highlightTone={
                          step.id === 'lu-final-product' ? 'violet' : 'cyan'
                        }
                      />
                    </div>
                  )}
                </div>
              )}
            </article>
          )
        })}
      </section>

      {/* D. Educational Reference Guide */}
      <section className="dn-det-guide" aria-label="Determinant rules and concepts">
        <div className="dn-det-guide__header">
          <h2>Determinant Properties &amp; Row-Operation Rules</h2>
          <button
            type="button"
            className="dn-det-action-link"
            onClick={() => setShowGuide((prev) => !prev)}
          >
            {showGuide ? 'Hide Guide' : 'Show Guide'}
          </button>
        </div>

        {showGuide && (
          <div className="dn-det-guide__grid">
            {EDUCATIONAL_RULES.map((rule) => (
              <article key={rule.title} className="dn-det-guide__card">
                <h3>{rule.title}</h3>
                <p>{rule.body}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

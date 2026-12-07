import { useMemo, useState } from 'react'
import { MatrixBracketView } from '../../components/common/MatrixBracketView.jsx'
import {
  formatCharacteristicPolynomialText,
  generateEigenDerivationSteps,
} from '../../math/eigenvalueSteps.js'
import {
  formatComplexNumber,
  formatMathNumber,
} from '../../math/numberFormat.js'
import './EigenModule.css'

function getReliabilityMeta(decomposition) {
  if (decomposition.reliabilityStatus === 'numerical-failure') {
    return {
      toneClass: 'dn-eigen-note--failure',
      badgeClass: 'dn-badge--negative',
      label: 'Numerical Failure',
    }
  }
  if (decomposition.reliabilityStatus === 'uncertain') {
    return {
      toneClass: 'dn-eigen-note--uncertain',
      badgeClass: 'dn-badge--warning',
      label: 'Numerically Uncertain',
    }
  }
  return {
    toneClass: 'dn-eigen-note--reliable',
    badgeClass: 'dn-badge--positive',
    label: 'Numerically Reliable',
  }
}

function getStageBadgeText(stage) {
  if (stage === 'polynomial') return 'Characteristic Poly'
  if (stage === 'solver') return 'Root Solver'
  return 'Eigenspace Derivation'
}

export function EigenMath({ matrix, decomposition }) {
  const [stepCursor, setStepCursor] = useState(0)
  const [showAllSteps, setShowAllSteps] = useState(false)
  const [highlightsEnabled, setHighlightsEnabled] = useState(true)
  const [selectedEigIdx, setSelectedEigIdx] = useState(0)

  const polyText = useMemo(
    () => formatCharacteristicPolynomialText(decomposition),
    [decomposition]
  )

  const derivation = useMemo(
    () => generateEigenDerivationSteps(decomposition),
    [decomposition]
  )

  const steps = derivation.steps
  const safeCursor = steps.length > 0 ? Math.min(stepCursor, steps.length - 1) : 0
  const currentStep = steps[safeCursor] || null
  const reliability = getReliabilityMeta(decomposition)
  const charPoly = decomposition.characteristicPolynomial

  const handleJumpToEigenvalue = (eigIdx) => {
    setSelectedEigIdx(eigIdx)
    const targetIdx = steps.findIndex(
      (s) => s.stage === 'eigenspace' && s.eigenvalueIndex === eigIdx
    )
    if (targetIdx >= 0) {
      setShowAllSteps(false)
      setStepCursor(targetIdx)
    }
  }

  return (
    <div className="dn-eigen-math">
      {/* Characteristic Polynomial Hero */}
      <section className="dn-eigen-hero" aria-label="Characteristic Polynomial and Eigenvalue Summary">
        <div className="dn-eigen-hero__top">
          <div className="dn-eigen-badges">
            <span className="dn-badge dn-badge--amber">
              {decomposition.dimension}×{decomposition.dimension} Eigen Analysis
            </span>
            {decomposition.hasComplexEigenvalues ? (
              <span className="dn-badge dn-badge--cyan">Complex Spectrum</span>
            ) : (
              <span className="dn-badge dn-badge--positive">Real Spectrum</span>
            )}
            {decomposition.isDiagonalizable ? (
              <span className="dn-badge dn-badge--positive">Diagonalizable</span>
            ) : decomposition.isDefective ? (
              <span className="dn-badge dn-badge--warning">Defective (m_g &lt; m_a)</span>
            ) : null}
          </div>
          <span className={`dn-badge ${reliability.badgeClass}`}>
            {reliability.label}
          </span>
        </div>

        <div className="dn-eigen-poly-box">
          <span className="dn-eigen-poly-box__eyebrow">
            Characteristic Equation · det(A − λI) = 0
          </span>
          <strong className="dn-eigen-poly-box__formula">
            p(λ) = {polyText}
          </strong>
        </div>
      </section>

      <div className="dn-eigen-grid">
        {/* LEFT COLUMN: Original Matrix & Characteristic Invariants */}
        <section className="dn-eigen-panel" aria-label="Matrix and Scalar Invariants">
          <div className="dn-eigen-panel__header">
            <h3 className="dn-eigen-panel__title">Original Matrix A</h3>
            <span className="dn-badge dn-badge--cyan">
              {decomposition.dimension}×{decomposition.dimension}
            </span>
          </div>

          <div className="dn-eigen-matrix-wrap">
            <MatrixBracketView matrix={matrix} label="A =" compact />
          </div>

          <div className="dn-eigen-meta-list">
            <div className="dn-eigen-meta-row">
              <span>Trace tr(A) = Σλᵢ</span>
              <strong>{formatMathNumber(charPoly?.trace, 6)}</strong>
            </div>
            {decomposition.dimension === 3 ? (
              <div className="dn-eigen-meta-row">
                <span>Sum 2×2 Minors (c₂)</span>
                <strong>{formatMathNumber(charPoly?.minorSum2x2, 6)}</strong>
              </div>
            ) : null}
            <div className="dn-eigen-meta-row">
              <span>Determinant det(A) = ∏λᵢ</span>
              <strong>{formatMathNumber(charPoly?.determinant, 6)}</strong>
            </div>
            <div className="dn-eigen-meta-row">
              <span>Total Geometric Mult.</span>
              <strong>
                {decomposition.totalGeometricMultiplicity} / {decomposition.dimension}
              </strong>
            </div>
            <div className="dn-eigen-meta-row">
              <span>Max Residual ||Av − λv||</span>
              <strong>
                {typeof decomposition.maxResidual === 'number' &&
                Number.isFinite(decomposition.maxResidual)
                  ? decomposition.maxResidual.toExponential(2)
                  : '—'}
              </strong>
            </div>
          </div>

          <div className="dn-eigen-note">
            Every eigenvalue satisfies <code className="dn-mono">det(A − λI) = 0</code>{' '}
            and every eigenvector spans <code className="dn-mono">Null(A − λI)</code>.
            For repeated eigenvalues, algebraic multiplicity mₐ counts polynomial
            root multiplicity while geometric multiplicity m_g measures{' '}
            <code className="dn-mono">dim(E_λ)</code>.
          </div>
        </section>

        {/* CENTER COLUMN: Step-by-Step Derivation Engine */}
        <section className="dn-eigen-panel" aria-label="Eigenvalue and Eigenvector Derivation">
          <div className="dn-eigen-panel__header">
            <h3 className="dn-eigen-panel__title">Step-by-Step Derivation</h3>
            <span className="dn-badge dn-badge--amber">
              {steps.length} Steps
            </span>
          </div>

          <div className="dn-eigen-actions">
            <button
              type="button"
              className="dn-eigen-btn"
              disabled={showAllSteps || safeCursor === 0 || steps.length === 0}
              onClick={() => setStepCursor((prev) => Math.max(0, prev - 1))}
            >
              Previous Step
            </button>
            <button
              type="button"
              className="dn-eigen-btn"
              disabled={
                showAllSteps ||
                steps.length === 0 ||
                safeCursor >= steps.length - 1
              }
              onClick={() =>
                setStepCursor((prev) => Math.min(steps.length - 1, prev + 1))
              }
            >
              Next Step
            </button>
            <button
              type="button"
              className={`dn-eigen-btn${showAllSteps ? ' dn-eigen-btn--active' : ''}`}
              disabled={steps.length === 0}
              onClick={() => setShowAllSteps((prev) => !prev)}
            >
              {showAllSteps ? 'Single Step View' : 'Show All Steps'}
            </button>
            <button
              type="button"
              className="dn-eigen-btn"
              onClick={() => {
                setStepCursor(0)
                setShowAllSteps(false)
                setHighlightsEnabled(true)
              }}
            >
              Reset
            </button>
            <button
              type="button"
              className={`dn-eigen-btn${!highlightsEnabled ? ' dn-eigen-btn--active' : ''}`}
              onClick={() => setHighlightsEnabled((prev) => !prev)}
            >
              {highlightsEnabled ? 'Clear Highlights' : 'Show Highlights'}
            </button>
          </div>

          {showAllSteps ? (
            <div className="dn-eigen-step-list">
              {steps.map((step) => (
                <article key={step.stepNumber} className="dn-eigen-step-card">
                  <div className="dn-eigen-step-card__head">
                    <span className="dn-eigen-step-pill">
                      Step {step.stepNumber} of {steps.length}
                    </span>
                    <span className="dn-eigen-stage-pill">
                      {getStageBadgeText(step.stage)}
                    </span>
                  </div>
                  <strong style={{ fontSize: '0.9rem' }}>{step.title}</strong>
                  <div className="dn-eigen-expression">{step.expression}</div>
                  <p className="dn-eigen-panel__sub">{step.explanation}</p>
                  {step.matrixDisplay ? (
                    <div className="dn-eigen-matrix-wrap">
                      <MatrixBracketView
                        matrix={step.matrixDisplay.matrix}
                        label={step.matrixDisplay.label}
                        compact
                        highlightCells={
                          highlightsEnabled ? step.highlights : null
                        }
                      />
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : currentStep ? (
            <article className="dn-eigen-step-card">
              <div className="dn-eigen-step-card__head">
                <span className="dn-eigen-step-pill">
                  Step {currentStep.stepNumber} of {steps.length}
                </span>
                <span className="dn-eigen-stage-pill">
                  {getStageBadgeText(currentStep.stage)}
                </span>
              </div>
              <strong style={{ fontSize: '0.92rem' }}>{currentStep.title}</strong>
              <div className="dn-eigen-expression">{currentStep.expression}</div>
              <p className="dn-eigen-panel__sub">{currentStep.explanation}</p>
              {currentStep.matrixDisplay ? (
                <div className="dn-eigen-matrix-wrap">
                  <MatrixBracketView
                    matrix={currentStep.matrixDisplay.matrix}
                    label={currentStep.matrixDisplay.label}
                    compact
                    highlightCells={
                      highlightsEnabled ? currentStep.highlights : null
                    }
                  />
                </div>
              ) : null}
            </article>
          ) : null}
        </section>

        {/* RIGHT COLUMN: Eigenvalue & Eigenspace Cards + Reliability */}
        <section
          className="dn-eigen-panel dn-eigen-col-right"
          aria-label="Eigenvalues, Eigenvectors, and Multiplicity Analysis"
        >
          <div className="dn-eigen-panel__header">
            <h3 className="dn-eigen-panel__title">Eigenpairs &amp; Eigenspaces</h3>
            <span className="dn-badge dn-badge--cyan">
              {decomposition.eigenspaces.length} Distinct λ
            </span>
          </div>

          <div className="dn-eigen-space-list">
            {decomposition.eigenspaces.map((space, idx) => (
              <article key={idx} className="dn-eigen-space-card">
                <div className="dn-eigen-panel__header">
                  <span className="dn-eigen-space-card__value">
                    λ_{idx + 1} = {formatComplexNumber(space.eigenvalue, 6)}
                  </span>
                  <button
                    type="button"
                    className={`dn-eigen-btn${selectedEigIdx === idx ? ' dn-eigen-btn--active' : ''}`}
                    onClick={() => handleJumpToEigenvalue(idx)}
                  >
                    Inspect Steps
                  </button>
                </div>

                <div className="dn-eigen-mult-row">
                  <span>mₐ = {space.algebraicMultiplicity}</span>
                  <span>·</span>
                  <span>m_g = dim(E_λ) = {space.geometricMultiplicity}</span>
                  {space.isDefective ? (
                    <span className="dn-badge dn-badge--warning">Defective</span>
                  ) : null}
                  {!space.isReal ? (
                    <span className="dn-badge dn-badge--cyan">Complex</span>
                  ) : null}
                </div>

                {space.vectors.length === 0 ? (
                  <div className="dn-eigen-note dn-eigen-note--failure">
                    Nullspace basis could not be isolated reliably.
                  </div>
                ) : (
                  space.vectors.map((vItem, vIdx) => (
                    <div key={vIdx} className="dn-eigen-vec-item">
                      <div>
                        v_{idx + 1},{vIdx + 1} = [
                        {vItem.vector
                          .map((entry) => formatComplexNumber(entry, 5))
                          .join(', ')}
                        ]ᵀ
                      </div>
                      <span className="dn-eigen-vec-item__residual">
                        Residual ||Av − λv||_rel ={' '}
                        {vItem.relResidual.toExponential(2)}
                      </span>
                    </div>
                  ))
                )}
              </article>
            ))}
          </div>

          <div className={`dn-eigen-note ${reliability.toneClass}`}>
            <div className="dn-eigen-panel__header" style={{ marginBottom: '0.35rem' }}>
              <strong>Numerical Reliability</strong>
              <span className={`dn-badge ${reliability.badgeClass}`}>
                {reliability.label}
              </span>
            </div>
            {decomposition.reliabilityNotes.map((note) => (
              <p key={note} style={{ margin: '0.22rem 0' }}>
                {note}
              </p>
            ))}
            <p style={{ margin: '0.35rem 0 0', opacity: 0.85, fontSize: '0.78rem' }}>
              Computed in IEEE-754 double precision; residuals validate every
              eigenpair via Av − λv rather than assuming exact arithmetic.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { MatrixBracketView } from '../../components/common/MatrixBracketView.jsx'
import { formatMathNumber } from '../../math/numberFormat.js'
import { generateQuadraticFormSteps } from '../../math/quadraticFormSteps.js'
import './QuadraticFormsModule.css'

function formatRealGrid(mat) {
  if (!mat) return null
  return mat.map((row) => row.map((v) => formatMathNumber(v, 5)))
}

function getDefinitenessBadge(classification) {
  switch (classification) {
    case 'positive-definite':
      return 'dn-badge--positive'
    case 'negative-definite':
      return 'dn-badge--negative'
    case 'indefinite':
      return 'dn-badge--warning'
    case 'positive-semidefinite':
    case 'negative-semidefinite':
      return 'dn-badge--cyan'
    default:
      return 'dn-badge--amber'
  }
}

function getReliabilityMeta(qfResult) {
  if (qfResult.reliabilityStatus === 'numerical-failure') {
    return {
      toneClass: 'dn-qf-note--failure',
      badgeClass: 'dn-badge--negative',
      label: 'Numerical Failure',
    }
  }
  if (qfResult.reliabilityStatus === 'uncertain') {
    return {
      toneClass: 'dn-qf-note--uncertain',
      badgeClass: 'dn-badge--warning',
      label: 'Near-Zero Sensitivity',
    }
  }
  return {
    toneClass: 'dn-qf-note--reliable',
    badgeClass: 'dn-badge--positive',
    label: 'Numerically Reliable',
  }
}

export function QuadraticFormsMath({ qfResult }) {
  const [stepCursor, setStepCursor] = useState(0)
  const [showAllSteps, setShowAllSteps] = useState(false)
  const [highlightsEnabled, setHighlightsEnabled] = useState(true)

  const derivation = useMemo(
    () => generateQuadraticFormSteps(qfResult),
    [qfResult]
  )

  const steps = derivation.steps
  const safeCursor = steps.length > 0 ? Math.min(stepCursor, steps.length - 1) : 0
  const currentStep = steps[safeCursor] || null
  const reliability = getReliabilityMeta(qfResult)

  return (
    <div className="dn-qf-math">
      {/* Hero Expressions & Definiteness Classification */}
      <section className="dn-qf-hero" aria-label="Quadratic Form Overview">
        <div className="dn-qf-hero__top">
          <div className="dn-qf-badges">
            <span className="dn-badge dn-badge--amber">
              {qfResult.dimension}×{qfResult.dimension} Quadratic Form
            </span>
            <span className={`dn-badge ${getDefinitenessBadge(qfResult.classification)}`}>
              {qfResult.label}
            </span>
            <span className="dn-badge dn-badge--cyan">
              Inertia {qfResult.signature}
            </span>
          </div>
          <span className={`dn-badge ${reliability.badgeClass}`}>
            {reliability.label}
          </span>
        </div>

        <div className="dn-qf-expr-grid">
          <div className="dn-qf-expr-box">
            <span className="dn-qf-expr-box__eyebrow">Standard Form · Q(x) = xᵀAx</span>
            <strong className="dn-qf-expr-box__formula">
              Q(x) = {qfResult.expressionSymmetric}
            </strong>
          </div>
          <div className="dn-qf-expr-box">
            <span className="dn-qf-expr-box__eyebrow">Principal Axes Form · Q(y) = yᵀDy</span>
            <strong className="dn-qf-expr-box__formula" style={{ color: 'var(--accent-cyan-bright)' }}>
              Q(y) = {qfResult.expressionPrincipalAxes}
            </strong>
          </div>
        </div>
      </section>

      <div className="dn-qf-grid">
        {/* LEFT COLUMN: A_s, Eigenvalues, Inertia, Rank & Determinant */}
        <section className="dn-qf-panel" aria-label="Symmetric Matrix and Spectral Classification">
          <div className="dn-qf-panel__header">
            <h3 className="dn-qf-panel__title">Symmetric Matrix A_s</h3>
            <span className="dn-badge dn-badge--cyan">
              {qfResult.isOriginallySymmetric ? 'A = Aᵀ' : '½(A + Aᵀ)'}
            </span>
          </div>

          <div className="dn-qf-matrix-row">
            <MatrixBracketView
              matrix={formatRealGrid(qfResult.symmetricMatrix)}
              label="A_s ="
              compact
            />
          </div>

          <div className="dn-qf-meta-list">
            <div className="dn-qf-meta-row">
              <span>Classification</span>
              <strong>{qfResult.label}</strong>
            </div>
            <div className="dn-qf-meta-row">
              <span>Signature (n₊, n₋, n₀)</span>
              <strong>{qfResult.signature}</strong>
            </div>
            <div className="dn-qf-meta-row">
              <span>Rank(A_s)</span>
              <strong>{qfResult.rank} / {qfResult.dimension}</strong>
            </div>
            <div className="dn-qf-meta-row">
              <span>det(A_s)</span>
              <strong>{formatMathNumber(qfResult.determinantResult?.value, 6)}</strong>
            </div>
            {qfResult.eigenvalues.map((lam, idx) => (
              <div key={idx} className="dn-qf-meta-row">
                <span>λ_{idx + 1} (Curvature Axis q_{idx + 1})</span>
                <strong>{formatMathNumber(lam, 6)}</strong>
              </div>
            ))}
          </div>

          <div className="dn-qf-note">
            Classification uses all symmetric eigenvalues rather than determinant
            sign alone, distinguishing negative definite forms (where det &gt; 0
            in 2D!) from positive definite and indefinite forms.
          </div>
        </section>

        {/* CENTER COLUMN: 12-Step Derivation Lab */}
        <section className="dn-qf-panel" aria-label="Quadratic Form Step Derivation">
          <div className="dn-qf-panel__header">
            <h3 className="dn-qf-panel__title">Step-by-Step Derivation</h3>
            <span className="dn-badge dn-badge--amber">{steps.length} Steps</span>
          </div>

          <div className="dn-qf-actions">
            <button
              type="button"
              className="dn-qf-btn"
              disabled={showAllSteps || safeCursor === 0 || steps.length === 0}
              onClick={() => setStepCursor((prev) => Math.max(0, prev - 1))}
            >
              Previous Step
            </button>
            <button
              type="button"
              className="dn-qf-btn"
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
              className={`dn-qf-btn${showAllSteps ? ' dn-qf-btn--active' : ''}`}
              disabled={steps.length === 0}
              onClick={() => setShowAllSteps((prev) => !prev)}
            >
              {showAllSteps ? 'Single Step View' : 'Show All Steps'}
            </button>
            <button
              type="button"
              className="dn-qf-btn"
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
              className={`dn-qf-btn${!highlightsEnabled ? ' dn-qf-btn--active' : ''}`}
              onClick={() => setHighlightsEnabled((prev) => !prev)}
            >
              {highlightsEnabled ? 'Clear Highlights' : 'Show Highlights'}
            </button>
          </div>

          {showAllSteps ? (
            <div className="dn-qf-step-list">
              {steps.map((step) => (
                <article key={step.stepNumber} className="dn-qf-step-card">
                  <div className="dn-qf-step-card__head">
                    <span className="dn-qf-step-pill">
                      Step {step.stepNumber} of {steps.length}
                    </span>
                    <span className="dn-qf-stage-pill">{step.stage}</span>
                  </div>
                  <strong style={{ fontSize: '0.9rem' }}>{step.title}</strong>
                  <div className="dn-qf-expression">{step.expression}</div>
                  <p className="dn-qf-panel__sub">{step.explanation}</p>
                  {step.matrixDisplay ? (
                    <div className="dn-qf-matrix-row">
                      <MatrixBracketView
                        matrix={step.matrixDisplay.matrix}
                        label={step.matrixDisplay.label}
                        compact
                        highlightCells={highlightsEnabled ? step.highlights : null}
                      />
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          ) : currentStep ? (
            <article className="dn-qf-step-card">
              <div className="dn-qf-step-card__head">
                <span className="dn-qf-step-pill">
                  Step {currentStep.stepNumber} of {steps.length}
                </span>
                <span className="dn-qf-stage-pill">{currentStep.stage}</span>
              </div>
              <strong style={{ fontSize: '0.92rem' }}>{currentStep.title}</strong>
              <div className="dn-qf-expression">{currentStep.expression}</div>
              <p className="dn-qf-panel__sub">{currentStep.explanation}</p>
              {currentStep.matrixDisplay ? (
                <div className="dn-qf-matrix-row">
                  <MatrixBracketView
                    matrix={currentStep.matrixDisplay.matrix}
                    label={currentStep.matrixDisplay.label}
                    compact
                    highlightCells={highlightsEnabled ? currentStep.highlights : null}
                  />
                </div>
              ) : null}
            </article>
          ) : null}
        </section>

        {/* RIGHT COLUMN: Orthogonal Transformation P, D & Verification */}
        <section
          className="dn-qf-panel dn-qf-col-right"
          aria-label="Principal Axes Transformation and Reliability"
        >
          <div className="dn-qf-panel__header">
            <h3 className="dn-qf-panel__title">Principal Axes (x = Py)</h3>
          </div>

          <div className="dn-qf-matrix-row">
            <MatrixBracketView
              matrix={formatRealGrid(qfResult.matrixP)}
              label="P ="
              compact
            />
          </div>
          <div className="dn-qf-matrix-row">
            <MatrixBracketView
              matrix={formatRealGrid(qfResult.matrixD)}
              label="D ="
              compact
              highlightCells={
                highlightsEnabled
                  ? Array.from({ length: qfResult.dimension }, (_, i) => ({
                      row: i,
                      col: i,
                      tone: 'amber',
                    }))
                  : null
              }
            />
          </div>

          <div className="dn-qf-meta-list">
            <div className="dn-qf-meta-row">
              <span>Orthogonality ||PᵀP − I||</span>
              <strong>{qfResult.orthogonalityError.toExponential(2)}</strong>
            </div>
            <div className="dn-qf-meta-row">
              <span>Transform ||PᵀA_sP − D||</span>
              <strong>{qfResult.diagonalizationRelError.toExponential(2)}</strong>
            </div>
            {qfResult.rotationAngleDeg !== null ? (
              <div className="dn-qf-meta-row">
                <span>Principal Rotation θ</span>
                <strong>{formatMathNumber(qfResult.rotationAngleDeg, 5)}°</strong>
              </div>
            ) : null}
          </div>

          <div className={`dn-qf-note ${reliability.toneClass}`}>
            <div className="dn-qf-panel__header" style={{ marginBottom: '0.35rem' }}>
              <strong>Numerical Reliability</strong>
              <span className={`dn-badge ${reliability.badgeClass}`}>
                {reliability.label}
              </span>
            </div>
            {qfResult.reliabilityNotes.map((note) => (
              <p key={note} style={{ margin: '0.2rem 0' }}>
                {note}
              </p>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

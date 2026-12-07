import { useMemo, useState } from 'react'
import { MatrixBracketView } from '../../components/common/MatrixBracketView.jsx'
import { generateDiagonalizationSteps } from '../../math/diagonalizationSteps.js'
import { formatComplexNumber } from '../../math/numberFormat.js'
import './DiagonalizationModule.css'

function formatComplexGrid(mat) {
  if (!mat) return null
  return mat.map((row) => row.map((z) => formatComplexNumber(z, 5)))
}

function getTypeBadge(diagResult) {
  if (diagResult.diagonalizationType === 'real') {
    return { label: 'Real Diagonalizable (A = P D P⁻¹)', cls: 'dn-badge--positive' }
  }
  if (diagResult.diagonalizationType === 'complex-only') {
    return { label: 'Complex Diagonalizable Over ℂ Only', cls: 'dn-badge--cyan' }
  }
  if (diagResult.diagonalizationType === 'not-diagonalizable') {
    return { label: 'Not Diagonalizable (Defective)', cls: 'dn-badge--negative' }
  }
  return { label: 'Numerical Failure', cls: 'dn-badge--negative' }
}

function getReliabilityMeta(diagResult) {
  if (diagResult.reliabilityStatus === 'numerical-failure') {
    return {
      toneClass: 'dn-diag-note--failure',
      badgeClass: 'dn-badge--negative',
      label: 'Numerical Failure',
    }
  }
  if (diagResult.reliabilityStatus === 'uncertain') {
    return {
      toneClass: 'dn-diag-note--uncertain',
      badgeClass: 'dn-badge--warning',
      label: 'Numerically Uncertain',
    }
  }
  return {
    toneClass: 'dn-diag-note--reliable',
    badgeClass: 'dn-badge--positive',
    label: 'Numerically Reliable',
  }
}

export function DiagonalizationMath({ matrix, diagResult }) {
  const [stepCursor, setStepCursor] = useState(0)
  const [showAllSteps, setShowAllSteps] = useState(false)
  const [highlightsEnabled, setHighlightsEnabled] = useState(true)

  const derivation = useMemo(
    () => generateDiagonalizationSteps(diagResult),
    [diagResult]
  )

  const steps = derivation.steps
  const safeCursor = steps.length > 0 ? Math.min(stepCursor, steps.length - 1) : 0
  const currentStep = steps[safeCursor] || null
  const typeBadge = getTypeBadge(diagResult)
  const reliability = getReliabilityMeta(diagResult)
  const decomp = diagResult.eigenDecomposition

  return (
    <div className="dn-diag-math">
      {/* Top Hero Banner */}
      <section className="dn-diag-hero" aria-label="Diagonalization Status Overview">
        <div className="dn-diag-hero__top">
          <div className="dn-diag-badges">
            <span className="dn-badge dn-badge--amber">
              {diagResult.dimension}×{diagResult.dimension} Diagonalization
            </span>
            <span className={`dn-badge ${typeBadge.cls}`}>{typeBadge.label}</span>
          </div>
          <span className={`dn-badge ${reliability.badgeClass}`}>
            {reliability.label}
          </span>
        </div>

        <p className="dn-diag-panel__sub">{diagResult.reason}</p>

        {diagResult.isDiagonalizableOverC && diagResult.matrixP ? (
          <div className="dn-diag-matrix-row">
            <MatrixBracketView
              matrix={formatComplexGrid(diagResult.matrixP)}
              label="P ="
              compact
            />
            <MatrixBracketView
              matrix={formatComplexGrid(diagResult.matrixD)}
              label="D ="
              compact
              highlightCells={
                highlightsEnabled
                  ? Array.from({ length: diagResult.dimension }, (_, i) => ({
                      row: i,
                      col: i,
                      tone: 'amber',
                    }))
                  : null
              }
            />
            <MatrixBracketView
              matrix={formatComplexGrid(diagResult.matrixPInverse)}
              label="P⁻¹ ="
              compact
            />
          </div>
        ) : null}
      </section>

      <div className="dn-diag-grid">
        {/* LEFT COLUMN: Original Matrix & Multiplicities */}
        <section className="dn-diag-panel" aria-label="Original Matrix and Eigenspace Counts">
          <div className="dn-diag-panel__header">
            <h3 className="dn-diag-panel__title">Original Matrix A</h3>
            <span className="dn-badge dn-badge--cyan">
              {diagResult.dimension}×{diagResult.dimension}
            </span>
          </div>

          <div className="dn-diag-matrix-row">
            <MatrixBracketView matrix={matrix} label="A =" compact />
          </div>

          <div className="dn-diag-meta-list">
            <div className="dn-diag-meta-row">
              <span>Independent Eigenvectors</span>
              <strong>
                {decomp?.totalGeometricMultiplicity ?? 0} / {diagResult.dimension}
              </strong>
            </div>
            <div className="dn-diag-meta-row">
              <span>Real Diagonalizable</span>
              <strong>{diagResult.isDiagonalizableOverR ? 'Yes (ℝ)' : 'No'}</strong>
            </div>
            <div className="dn-diag-meta-row">
              <span>Complex Diagonalizable</span>
              <strong>{diagResult.isDiagonalizableOverC ? 'Yes (ℂ)' : 'No'}</strong>
            </div>
            <div className="dn-diag-meta-row">
              <span>Reconstruction ||PDP⁻¹ − A||</span>
              <strong>
                {typeof diagResult.reconstructionRelError === 'number' &&
                Number.isFinite(diagResult.reconstructionRelError)
                  ? diagResult.reconstructionRelError.toExponential(2)
                  : 'N/A'}
              </strong>
            </div>
          </div>

          {decomp?.eigenspaces ? (
            <div className="dn-diag-meta-list">
              {decomp.eigenspaces.map((sp, idx) => (
                <div key={idx} className="dn-diag-meta-row">
                  <span>λ_{idx + 1} = {formatComplexNumber(sp.eigenvalue, 4)}</span>
                  <strong>
                    mₐ={sp.algebraicMultiplicity}, m_g={sp.geometricMultiplicity}
                  </strong>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {/* CENTER COLUMN: Derivation Navigator */}
        <section className="dn-diag-panel" aria-label="Step-by-Step Diagonalization Derivation">
          <div className="dn-diag-panel__header">
            <h3 className="dn-diag-panel__title">Step-by-Step Derivation</h3>
            <span className="dn-badge dn-badge--amber">{steps.length} Steps</span>
          </div>

          <div className="dn-diag-actions">
            <button
              type="button"
              className="dn-diag-btn"
              disabled={showAllSteps || safeCursor === 0 || steps.length === 0}
              onClick={() => setStepCursor((prev) => Math.max(0, prev - 1))}
            >
              Previous Step
            </button>
            <button
              type="button"
              className="dn-diag-btn"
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
              className={`dn-diag-btn${showAllSteps ? ' dn-diag-btn--active' : ''}`}
              disabled={steps.length === 0}
              onClick={() => setShowAllSteps((prev) => !prev)}
            >
              {showAllSteps ? 'Single Step View' : 'Show All Steps'}
            </button>
            <button
              type="button"
              className="dn-diag-btn"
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
              className={`dn-diag-btn${!highlightsEnabled ? ' dn-diag-btn--active' : ''}`}
              onClick={() => setHighlightsEnabled((prev) => !prev)}
            >
              {highlightsEnabled ? 'Clear Highlights' : 'Show Highlights'}
            </button>
          </div>

          {showAllSteps ? (
            <div className="dn-diag-step-list">
              {steps.map((step) => (
                <article key={step.stepNumber} className="dn-diag-step-card">
                  <div className="dn-diag-step-card__head">
                    <span className="dn-diag-step-pill">
                      Step {step.stepNumber} of {steps.length}
                    </span>
                    <span className="dn-diag-stage-pill">{step.stage}</span>
                  </div>
                  <strong style={{ fontSize: '0.9rem' }}>{step.title}</strong>
                  <div className="dn-diag-expression">{step.expression}</div>
                  <p className="dn-diag-panel__sub">{step.explanation}</p>
                  {step.matrixDisplay ? (
                    <div className="dn-diag-matrix-row">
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
            <article className="dn-diag-step-card">
              <div className="dn-diag-step-card__head">
                <span className="dn-diag-step-pill">
                  Step {currentStep.stepNumber} of {steps.length}
                </span>
                <span className="dn-diag-stage-pill">{currentStep.stage}</span>
              </div>
              <strong style={{ fontSize: '0.92rem' }}>{currentStep.title}</strong>
              <div className="dn-diag-expression">{currentStep.expression}</div>
              <p className="dn-diag-panel__sub">{currentStep.explanation}</p>
              {currentStep.matrixDisplay ? (
                <div className="dn-diag-matrix-row">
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

        {/* RIGHT COLUMN: Reconstruction & Reliability */}
        <section
          className="dn-diag-panel dn-diag-col-right"
          aria-label="Reconstruction Verification and Reliability"
        >
          <div className="dn-diag-panel__header">
            <h3 className="dn-diag-panel__title">Verification &amp; Diagnostics</h3>
          </div>

          {diagResult.reconstructedMatrix ? (
            <>
              <div className="dn-diag-matrix-row">
                <MatrixBracketView
                  matrix={formatComplexGrid(diagResult.reconstructedMatrix)}
                  label="P D P⁻¹ ="
                  compact
                />
              </div>
              <div className="dn-diag-meta-list">
                <div className="dn-diag-meta-row">
                  <span>Max Entry Error</span>
                  <strong>{diagResult.reconstructionAbsError.toExponential(2)}</strong>
                </div>
                <div className="dn-diag-meta-row">
                  <span>Relative Error</span>
                  <strong>{diagResult.reconstructionRelError.toExponential(2)}</strong>
                </div>
                {diagResult.diagonalizationType === 'complex-only' ? (
                  <div className="dn-diag-meta-row">
                    <span>Imaginary Cancellation Leak</span>
                    <strong>{diagResult.maxImaginaryLeak.toExponential(2)}</strong>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div className="dn-diag-note dn-diag-note--failure">
              Reconstruction P D P⁻¹ is impossible because the matrix lacks n
              linearly independent eigenvectors (P would not be invertible).
            </div>
          )}

          <div className={`dn-diag-note ${reliability.toneClass}`}>
            <div className="dn-diag-panel__header" style={{ marginBottom: '0.35rem' }}>
              <strong>Numerical Reliability</strong>
              <span className={`dn-badge ${reliability.badgeClass}`}>
                {reliability.label}
              </span>
            </div>
            {diagResult.reliabilityNotes.map((note) => (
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

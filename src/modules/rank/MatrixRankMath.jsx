import { useMemo, useState } from 'react'
import { MatrixBracketView } from '../../components/common/MatrixBracketView.jsx'
import { generateRowReductionSteps } from '../../math/rowReductionSteps.js'
import './MatrixRank.css'

function formatRowColIndices(indices, prefix) {
  if (!indices || indices.length === 0) return ['None']
  return indices.map((idx) => `${prefix} ${idx + 1}`)
}

function getReliabilityMeta(rankResult) {
  if (rankResult.reliabilityStatus === 'numerical-failure') {
    return {
      toneClass: 'dn-rank-note--failure',
      badgeClass: 'dn-badge--negative',
      label: 'Numerical Failure (Undetermined)',
    }
  }
  if (rankResult.reliabilityStatus === 'uncertain') {
    return {
      toneClass: 'dn-rank-note--uncertain',
      badgeClass: 'dn-badge--warning',
      label: 'Near-Zero / Tolerance Sensitive',
    }
  }
  return {
    toneClass: 'dn-rank-note--reliable',
    badgeClass: 'dn-badge--positive',
    label: 'Numerically Stable Pivots',
  }
}

export function MatrixRankMath({ matrix, rankResult }) {
  const [targetForm, setTargetForm] = useState('rref')
  const [stepCursor, setStepCursor] = useState(0)
  const [showAllSteps, setShowAllSteps] = useState(false)
  const [highlightsEnabled, setHighlightsEnabled] = useState(true)

  const derivation = useMemo(
    () => generateRowReductionSteps(rankResult, targetForm),
    [rankResult, targetForm]
  )

  const steps = derivation.steps
  const safeStepIndex = steps.length > 0 ? Math.min(stepCursor, steps.length - 1) : 0
  const currentStep = steps[safeStepIndex] || null
  const reliability = getReliabilityMeta(rankResult)

  const handleSelectForm = (nextForm) => {
    setTargetForm(nextForm)
    setStepCursor(0)
  }

  const handleReset = () => {
    setStepCursor(0)
    setShowAllSteps(false)
    setHighlightsEnabled(true)
  }

  const maxPossibleRank = Math.min(rankResult.rows, rankResult.cols)

  return (
    <div className="dn-rank-math">
      <div className="dn-rank-math__grid">
        {/* LEFT COLUMN: Original Matrix & Structural Scope */}
        <section className="dn-rank-panel" aria-label="Original Matrix Reference">
          <div className="dn-rank-panel__header">
            <h3 className="dn-rank-panel__title">Original Matrix A</h3>
            <span className="dn-badge dn-badge--cyan">
              {rankResult.rows}×{rankResult.cols}
            </span>
          </div>

          <div className="dn-rank-ref-matrix">
            <MatrixBracketView matrix={matrix} label="A =" compact />
          </div>

          <div className="dn-rank-meta-list">
            <div className="dn-rank-meta-row">
              <span>Dimensions (m × n)</span>
              <strong>
                {rankResult.rows} × {rankResult.cols}
              </strong>
            </div>
            <div className="dn-rank-meta-row">
              <span>Max Possible Rank</span>
              <strong>{maxPossibleRank}</strong>
            </div>
            <div className="dn-rank-meta-row">
              <span>Matrix Shape</span>
              <strong>
                {rankResult.rows === rankResult.cols ? 'Square' : 'Rectangular'}
              </strong>
            </div>
            <div className="dn-rank-meta-row">
              <span>Pivot Strategy</span>
              <strong>Partial Pivoting</strong>
            </div>
          </div>

          <div className="dn-rank-note">
            <strong>Row Equivalence Preserves Spaces:</strong> Elementary row
            operations (swapping, scaling, replacing) transform <code>A</code> into
            REF/RREF without altering its rank, pivot column indices, or null space.
          </div>
        </section>

        {/* CENTER COLUMN: Interactive Row Reduction Derivation */}
        <section className="dn-rank-panel" aria-label="Row Reduction Derivation">
          <div className="dn-rank-panel__header">
            <h3 className="dn-rank-panel__title">
              Row Reduction Lab ({targetForm.toUpperCase()})
            </h3>
            <div className="dn-rank-form-tabs" role="tablist" aria-label="Target echelon form">
              <button
                type="button"
                role="tab"
                aria-selected={targetForm === 'ref'}
                className={`dn-rank-form-tab${targetForm === 'ref' ? ' dn-rank-form-tab--active' : ''}`}
                onClick={() => handleSelectForm('ref')}
              >
                REF (Forward)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={targetForm === 'rref'}
                className={`dn-rank-form-tab${targetForm === 'rref' ? ' dn-rank-form-tab--active' : ''}`}
                onClick={() => handleSelectForm('rref')}
              >
                RREF (Reduced)
              </button>
            </div>
          </div>

          <div className="dn-rank-controls-bar">
            <div className="dn-rank-step-actions">
              <button
                type="button"
                className="dn-rank-btn"
                disabled={showAllSteps || safeStepIndex === 0 || steps.length === 0}
                onClick={() => setStepCursor((prev) => Math.max(0, prev - 1))}
              >
                Previous Step
              </button>
              <button
                type="button"
                className="dn-rank-btn"
                disabled={
                  showAllSteps ||
                  steps.length === 0 ||
                  safeStepIndex >= steps.length - 1
                }
                onClick={() =>
                  setStepCursor((prev) => Math.min(steps.length - 1, prev + 1))
                }
              >
                Next Step
              </button>
              <button
                type="button"
                className={`dn-rank-btn${showAllSteps ? ' dn-rank-btn--active' : ''}`}
                disabled={steps.length === 0}
                onClick={() => setShowAllSteps((prev) => !prev)}
              >
                {showAllSteps ? 'Single Step View' : 'Show All Steps'}
              </button>
              <button
                type="button"
                className="dn-rank-btn"
                onClick={handleReset}
              >
                Reset Derivation
              </button>
              <button
                type="button"
                className={`dn-rank-btn${!highlightsEnabled ? ' dn-rank-btn--active' : ''}`}
                onClick={() => setHighlightsEnabled((prev) => !prev)}
              >
                {highlightsEnabled ? 'Clear Highlights' : 'Show Highlights'}
              </button>
            </div>
          </div>

          {highlightsEnabled ? (
            <div className="dn-rank-legend" aria-label="Cell highlight color legend">
              <span className="dn-rank-legend__item">
                <span className="dn-rank-legend__swatch dn-rank-legend__swatch--cyan" />
                Pivot Entry
              </span>
              <span className="dn-rank-legend__item">
                <span className="dn-rank-legend__swatch dn-rank-legend__swatch--amber" />
                Modified / Scaled Row
              </span>
              <span className="dn-rank-legend__item">
                <span className="dn-rank-legend__swatch dn-rank-legend__swatch--coral" />
                Eliminated Entry
              </span>
              <span className="dn-rank-legend__item">
                <span className="dn-rank-legend__swatch dn-rank-legend__swatch--soft-cyan" />
                Swapped Row
              </span>
            </div>
          ) : null}

          {steps.length === 0 ? (
            <div className="dn-rank-note">{derivation.summaryMessage}</div>
          ) : showAllSteps ? (
            <div className="dn-rank-step-list">
              {steps.map((step) => (
                <article key={step.stepNumber} className="dn-rank-step-card">
                  <div className="dn-rank-step-card__head">
                    <span className="dn-rank-step-pill">
                      Step {step.stepNumber} of {steps.length}
                    </span>
                    <span className="dn-rank-phase-pill">
                      {step.phase === 'ref' ? 'Forward REF' : 'Backward RREF'}
                    </span>
                  </div>
                  <div className="dn-rank-step-notation">{step.notation}</div>
                  <p className="dn-rank-step-explanation">{step.explanation}</p>
                  <div className="dn-rank-step-matrices">
                    <MatrixBracketView
                      matrix={step.beforeMatrix}
                      label="Before"
                      compact
                    />
                    <span className="dn-rank-step-arrow" aria-hidden="true">
                      →
                    </span>
                    <MatrixBracketView
                      matrix={step.afterMatrix}
                      label="After"
                      compact
                      highlightCells={highlightsEnabled ? step.highlightCells : null}
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : currentStep ? (
            <article className="dn-rank-step-card">
              <div className="dn-rank-step-card__head">
                <span className="dn-rank-step-pill">
                  Step {currentStep.stepNumber} of {steps.length}
                </span>
                <span className="dn-rank-phase-pill">
                  {currentStep.phase === 'ref' ? 'Forward REF' : 'Backward RREF'}
                </span>
              </div>
              <div className="dn-rank-step-notation">{currentStep.notation}</div>
              <p className="dn-rank-step-explanation">{currentStep.explanation}</p>
              <div className="dn-rank-step-matrices">
                <MatrixBracketView
                  matrix={currentStep.beforeMatrix}
                  label="Before"
                  compact
                />
                <span className="dn-rank-step-arrow" aria-hidden="true">
                  →
                </span>
                <MatrixBracketView
                  matrix={currentStep.afterMatrix}
                  label="After"
                  compact
                  highlightCells={highlightsEnabled ? currentStep.highlightCells : null}
                />
              </div>
            </article>
          ) : null}

          <div className="dn-rank-final-box">
            <div className="dn-rank-panel__header">
              <h4 className="dn-rank-panel__title">
                Final {targetForm.toUpperCase()} Matrix
              </h4>
              <span className="dn-badge dn-badge--positive">
                {rankResult.rank} Pivot{rankResult.rank === 1 ? '' : 's'}
              </span>
            </div>
            <p className="dn-rank-panel__sub">{derivation.summaryMessage}</p>
            <div className="dn-rank-ref-matrix">
              <MatrixBracketView
                matrix={derivation.finalMatrix}
                label={`${targetForm.toUpperCase()}(A) =`}
                compact
                highlightCells={
                  highlightsEnabled ? derivation.finalHighlights : null
                }
              />
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Rank, Nullity, Basis & Reliability Diagnostics */}
        <section
          className="dn-rank-panel dn-rank-math__col-right"
          aria-label="Rank and Subspace Interpretation"
        >
          <div className="dn-rank-panel__header">
            <h3 className="dn-rank-panel__title">Rank & Subspace Diagnostics</h3>
          </div>

          <div className="dn-rank-metrics-grid">
            <div className="dn-rank-metric-card">
              <span className="dn-rank-metric-card__label">Rank(A)</span>
              <strong className="dn-rank-metric-card__value dn-rank-metric-card__value--cyan">
                {rankResult.numericalFailure ? 'Undet.' : rankResult.rank}
              </strong>
            </div>
            <div className="dn-rank-metric-card">
              <span className="dn-rank-metric-card__label">Nullity(A)</span>
              <strong className="dn-rank-metric-card__value dn-rank-metric-card__value--amber">
                {rankResult.numericalFailure ? 'Undet.' : rankResult.nullity}
              </strong>
            </div>
          </div>

          <div className="dn-rank-identity-banner">
            Rank–Nullity Theorem: {rankResult.rank} + {rankResult.nullity} ={' '}
            {rankResult.cols} columns
          </div>

          <div className="dn-rank-badges">
            {rankResult.isFullRank ? (
              <span className="dn-badge dn-badge--positive">Full Rank</span>
            ) : (
              <span className="dn-badge dn-badge--warning">Rank Deficient</span>
            )}
            {rankResult.isFullRowRank ? (
              <span className="dn-badge dn-badge--cyan">Full Row Rank</span>
            ) : null}
            {rankResult.isFullColumnRank ? (
              <span className="dn-badge dn-badge--cyan">Full Column Rank</span>
            ) : null}
            {rankResult.isZeroMatrix ? (
              <span className="dn-badge dn-badge--negative">Zero Matrix</span>
            ) : null}
          </div>

          <div className="dn-rank-chip-group">
            <span className="dn-rank-chip-group__label">
              Pivot Positions ({rankResult.pivotPositions.length})
            </span>
            <div className="dn-rank-chips">
              {rankResult.pivotPositions.length === 0 ? (
                <span className="dn-rank-chip">None</span>
              ) : (
                rankResult.pivotPositions.map((pos) => (
                  <span
                    key={`${pos.row}-${pos.col}`}
                    className="dn-rank-chip dn-rank-chip--pivot"
                  >
                    ({pos.row + 1}, {pos.col + 1})
                  </span>
                ))
              )}
            </div>
          </div>

          <div className="dn-rank-chip-group">
            <span className="dn-rank-chip-group__label">
              Pivot Columns (Basis for Col(A))
            </span>
            <div className="dn-rank-chips">
              {formatRowColIndices(rankResult.independentOriginalColumns, 'Col').map(
                (label) => (
                  <span
                    key={label}
                    className={`dn-rank-chip${label === 'None' ? '' : ' dn-rank-chip--pivot'}`}
                  >
                    {label}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="dn-rank-chip-group">
            <span className="dn-rank-chip-group__label">
              Free Columns (Null Space Parameters)
            </span>
            <div className="dn-rank-chips">
              {formatRowColIndices(rankResult.freeColumns, 'Col').map((label) => (
                <span
                  key={label}
                  className={`dn-rank-chip${label === 'None' ? '' : ' dn-rank-chip--free'}`}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          <div className="dn-rank-chip-group">
            <span className="dn-rank-chip-group__label">
              Independent Original Rows (Basis for Row(A))
            </span>
            <div className="dn-rank-chips">
              {formatRowColIndices(rankResult.independentOriginalRows, 'Row').map(
                (label) => (
                  <span
                    key={label}
                    className={`dn-rank-chip${label === 'None' ? '' : ' dn-rank-chip--pivot'}`}
                  >
                    {label}
                  </span>
                )
              )}
            </div>
          </div>

          <div className={`dn-rank-note ${reliability.toneClass}`}>
            <div className="dn-rank-panel__header" style={{ marginBottom: '0.35rem' }}>
              <strong>Numerical Reliability</strong>
              <span className={`dn-badge ${reliability.badgeClass}`}>
                {reliability.label}
              </span>
            </div>
            {rankResult.reliabilityNotes.map((note) => (
              <p key={note} style={{ margin: '0.2rem 0' }}>
                {note}
              </p>
            ))}
            <p style={{ margin: '0.35rem 0 0', opacity: 0.85, fontSize: '0.78rem' }}>
              Row reduction uses IEEE-754 floating-point arithmetic with per-row
              scale-aware tolerances rather than exact symbolic arithmetic.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { GlowingButton } from '../components/common/GlowingButton.jsx'
import {
  MAX_DIMENSION,
  MIN_DIMENSION,
  getDimensionCapabilities,
} from '../state/studioConfig.js'
import { DeterNovaMark } from '../visualization/VectorGlyphs.jsx'
import './SizeSelectionPage.css'

function ArrowLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M12.75 8H3.25M3.25 8L7.25 4M3.25 8L7.25 12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.25 8H12.75M12.75 8L8.75 4M12.75 8L8.75 12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Preview2DGlyph() {
  return (
    <svg width="150" height="106" viewBox="0 0 150 106" fill="none" aria-hidden="true">
      <g stroke="#64748b" strokeOpacity="0.24" strokeWidth="1">
        <line x1="20" y1="20" x2="130" y2="20" />
        <line x1="20" y1="53" x2="130" y2="53" />
        <line x1="20" y1="86" x2="130" y2="86" />
        <line x1="35" y1="12" x2="35" y2="94" />
        <line x1="75" y1="12" x2="75" y2="94" />
        <line x1="115" y1="12" x2="115" y2="94" />
      </g>
      <polygon
        points="42,84 102,72 118,24 58,36"
        fill="rgba(34, 211, 238, 0.16)"
        stroke="#67e8f9"
        strokeWidth="1.5"
      />
      <path d="M42 84L102 72" stroke="#67e8f9" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M42 84L58 36" stroke="#c084fc" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="42" cy="84" r="3.2" fill="#eef4ff" />
    </svg>
  )
}

function Preview3DGlyph() {
  return (
    <svg width="150" height="106" viewBox="0 0 150 106" fill="none" aria-hidden="true">
      <polygon
        points="75,16 116,35 116,74 75,92 34,74 34,35"
        fill="rgba(168, 85, 247, 0.12)"
        stroke="#67e8f9"
        strokeOpacity="0.7"
        strokeWidth="1.4"
      />
      <path
        d="M75 16V54M75 54L116 35M75 54L34 35M75 54V92M34 74L75 54L116 74"
        stroke="#94a3b8"
        strokeOpacity="0.4"
        strokeWidth="1.15"
      />
      <path d="M75 54L114 36" stroke="#67e8f9" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M75 54L38 37" stroke="#c084fc" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M75 54V18" stroke="#eef4ff" strokeWidth="2" strokeLinecap="round" />
      <circle cx="75" cy="54" r="3.2" fill="#eef4ff" />
    </svg>
  )
}

export function SizeSelectionPage({
  initialPreset,
  initialDimensions,
  onBack,
  onContinue,
}) {
  const [selectedPreset, setSelectedPreset] = useState(initialPreset || '2x2')
  const [customRows, setCustomRows] = useState(
    initialPreset === 'custom' ? initialDimensions.rows : 3
  )
  const [customCols, setCustomCols] = useState(
    initialPreset === 'custom' ? initialDimensions.cols : 4
  )

  const activeDimensions =
    selectedPreset === '2x2'
      ? { rows: 2, cols: 2 }
      : selectedPreset === '3x3'
        ? { rows: 3, cols: 3 }
        : { rows: customRows, cols: customCols }

  const activeCapabilities = getDimensionCapabilities(activeDimensions)

  const stepDimension = (setter, delta) => {
    setter((prev) =>
      Math.max(MIN_DIMENSION, Math.min(MAX_DIMENSION, prev + delta))
    )
  }

  return (
    <div className="dn-size-page">
      <header className="dn-navbar">
        <div className="dn-container dn-navbar-inner">
          <button
            type="button"
            className="dn-brand"
            onClick={onBack}
            style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}
            aria-label="Back to DeterNova landing page"
          >
            <DeterNovaMark size={32} />
            <span className="dn-brand__title">DeterNova</span>
            <span className="dn-brand__tag">DIMENSION SETUP</span>
          </button>

          <GlowingButton
            size="sm"
            variant="ghost"
            iconPosition="leading"
            icon={<ArrowLeftIcon />}
            onClick={onBack}
          >
            Back to Home
          </GlowingButton>
        </div>
      </header>

      <main className="dn-size-main">
        <div className="dn-container dn-animate-in">
          <div className="dn-size-header">
            <span className="dn-badge">STEP 01 · MATRIX CONFIGURATION</span>
            <h1>Choose Your Matrix Space</h1>
            <p>
              Select a planar 2×2 or spatial 3×3 workspace for synchronized
              interactive geometry, or configure any custom m×n matrix (1–6)
              for full Mathematical Mode analysis.
            </p>
            <div className="dn-size-scope-banner" role="note">
              <span className="dn-dot-live" aria-hidden="true" />
              <span>
                <strong>Visualization Scope:</strong> Interactive 2D and 3D
                geometric visualization is initially available only for square{' '}
                <code className="dn-mono">2×2</code> and{' '}
                <code className="dn-mono">3×3</code> matrices. Rectangular and
                higher-order matrices open directly in Mathematical Mode.
              </span>
            </div>
          </div>

          <div className="dn-size-grid" role="radiogroup" aria-label="Matrix size options">
            {/* Option 1: 2x2 */}
            <div
              role="radio"
              aria-checked={selectedPreset === '2x2'}
              tabIndex={0}
              data-preset="2x2"
              className={[
                'dn-size-card',
                selectedPreset === '2x2' ? 'is-selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setSelectedPreset('2x2')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setSelectedPreset('2x2')
                }
              }}
            >
              <div className="dn-size-card__top">
                <span className="dn-badge">2D VISUALIZATION</span>
                <span className="dn-size-card__radio" aria-hidden="true">
                  <span className="dn-size-card__radio-dot" />
                </span>
              </div>

              <div className="dn-size-card__preview">
                <Preview2DGlyph />
              </div>

              <div>
                <h2>2×2 — Planar Space</h2>
                <p>
                  Explore ℝ² linear maps, signed determinant area, rank collapse,
                  2×2 eigenspaces, diagonalization, and conic level curves.
                </p>
              </div>

              <div className="dn-size-card__footer">
                <span className="dn-meta-pill">Visualize Mode: 2D</span>
                <span className="dn-meta-pill">Mathematical Mode</span>
              </div>
            </div>

            {/* Option 2: 3x3 */}
            <div
              role="radio"
              aria-checked={selectedPreset === '3x3'}
              tabIndex={0}
              data-preset="3x3"
              className={[
                'dn-size-card',
                selectedPreset === '3x3' ? 'is-selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setSelectedPreset('3x3')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setSelectedPreset('3x3')
                }
              }}
            >
              <div className="dn-size-card__top">
                <span className="dn-badge">3D VISUALIZATION</span>
                <span className="dn-size-card__radio" aria-hidden="true">
                  <span className="dn-size-card__radio-dot" />
                </span>
              </div>

              <div className="dn-size-card__preview">
                <Preview3DGlyph />
              </div>

              <div>
                <h2>3×3 — Spatial Space</h2>
                <p>
                  Inspect ℝ³ volume parallelepipeds, spatial subspace planes and
                  lines, 3D transformations, and full algebraic derivations.
                </p>
              </div>

              <div className="dn-size-card__footer">
                <span className="dn-meta-pill">Visualize Mode: 3D</span>
                <span className="dn-meta-pill">Mathematical Mode</span>
              </div>
            </div>

            {/* Option 3: Custom m x n */}
            <div
              role="radio"
              aria-checked={selectedPreset === 'custom'}
              tabIndex={0}
              data-preset="custom"
              className={[
                'dn-size-card',
                selectedPreset === 'custom' ? 'is-selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => setSelectedPreset('custom')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setSelectedPreset('custom')
                }
              }}
            >
              <div className="dn-size-card__top">
                <span className="dn-badge dn-badge--violet">
                  MATHEMATICAL MODE
                </span>
                <span className="dn-size-card__radio" aria-hidden="true">
                  <span className="dn-size-card__radio-dot" />
                </span>
              </div>

              <div className="dn-size-card__preview">
                <div
                  className="dn-mini-lattice"
                  style={{
                    gridTemplateColumns: `repeat(${customCols}, 12px)`,
                  }}
                  aria-hidden="true"
                >
                  {Array.from({ length: customRows * customCols }).map((_, idx) => {
                    const r = Math.floor(idx / customCols)
                    const c = idx % customCols
                    return (
                      <span
                        key={idx}
                        className={[
                          'dn-mini-lattice__cell',
                          r === c ? 'is-diag' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      />
                    )
                  })}
                </div>
              </div>

              <div>
                <h2>Custom Matrix ({customRows}×{customCols})</h2>
                <p>
                  Configure rectangular or higher-order matrices from 1×1 up to
                  6×6 for RREF rank, linear systems, and symbolic/numeric derivations.
                </p>
              </div>

              <div
                className="dn-custom-controls"
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedPreset('custom')
                }}
              >
                <div className="dn-dim-stepper">
                  <span className="dn-dim-stepper__label">Rows (m)</span>
                  <div className="dn-dim-stepper__box">
                    <button
                      type="button"
                      className="dn-dim-stepper__btn"
                      aria-label="Decrease rows"
                      disabled={customRows <= MIN_DIMENSION}
                      onClick={() => stepDimension(setCustomRows, -1)}
                    >
                      −
                    </button>
                    <span className="dn-dim-stepper__val">{customRows}</span>
                    <button
                      type="button"
                      className="dn-dim-stepper__btn"
                      aria-label="Increase rows"
                      disabled={customRows >= MAX_DIMENSION}
                      onClick={() => stepDimension(setCustomRows, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="dn-dim-stepper">
                  <span className="dn-dim-stepper__label">Cols (n)</span>
                  <div className="dn-dim-stepper__box">
                    <button
                      type="button"
                      className="dn-dim-stepper__btn"
                      aria-label="Decrease columns"
                      disabled={customCols <= MIN_DIMENSION}
                      onClick={() => stepDimension(setCustomCols, -1)}
                    >
                      −
                    </button>
                    <span className="dn-dim-stepper__val">{customCols}</span>
                    <button
                      type="button"
                      className="dn-dim-stepper__btn"
                      aria-label="Increase columns"
                      disabled={customCols >= MAX_DIMENSION}
                      onClick={() => stepDimension(setCustomCols, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="dn-size-card__footer">
                <span className="dn-meta-pill">
                  {getDimensionCapabilities({ rows: customRows, cols: customCols })
                    .canVisualize
                    ? 'Square 2×2/3×3: Visual + Math'
                    : 'Visual disabled (non-2×2/3×3)'}
                </span>
              </div>
            </div>
          </div>

          <div className="dn-glass-elevated dn-size-action-bar">
            <div className="dn-size-summary">
              <span className="dn-size-summary__primary">
                Selected Configuration: {activeDimensions.rows}×
                {activeDimensions.cols} Matrix
              </span>
              <span className="dn-size-summary__sub">
                {activeCapabilities.visualLabel} ·{' '}
                {activeCapabilities.isSquare
                  ? 'Square matrix (all 6 modules applicable)'
                  : 'Rectangular matrix (Rank & Toolkit applicable; square-only modules gated)'}
              </span>
            </div>

            <div className="dn-size-action-buttons">
              <GlowingButton
                variant="secondary"
                iconPosition="leading"
                icon={<ArrowLeftIcon />}
                onClick={onBack}
              >
                Back
              </GlowingButton>

              <GlowingButton
                variant="primary"
                size="lg"
                icon={<ArrowRightIcon />}
                onClick={() =>
                  onContinue({
                    rows: activeDimensions.rows,
                    cols: activeDimensions.cols,
                    preset: selectedPreset,
                  })
                }
              >
                Continue to Workspace
              </GlowingButton>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

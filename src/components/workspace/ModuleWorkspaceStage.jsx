import { DeterminantsModule } from '../../modules/determinants/DeterminantsModule.jsx'
import { DiagonalizationModule } from '../../modules/diagonalization/DiagonalizationModule.jsx'
import { EigenModule } from '../../modules/eigen/EigenModule.jsx'
import { QuadraticFormsModule } from '../../modules/quadraticForms/QuadraticFormsModule.jsx'
import { MatrixRankModule } from '../../modules/rank/MatrixRankModule.jsx'
import { MatrixToolkitModule } from '../../modules/toolkit/MatrixToolkitModule.jsx'
import { ModuleIcon } from '../../visualization/VectorGlyphs.jsx'
import { GlowingButton } from '../common/GlowingButton.jsx'
import { ModuleErrorBoundary } from '../common/ModuleErrorBoundary.jsx'
import './ModuleWorkspaceStage.css'

export function ModuleWorkspaceStage({
  activeModuleDef,
  dimensions,
  capabilities,
  mode,
  isMatrixValid,
  onSwitchToMath,
  onOpenSizeSelect,
}) {
  const isBlockedVisual = mode === 'visualize' && !capabilities.canVisualize
  const isSquareWarning =
    activeModuleDef.requiresSquare && !capabilities.isSquare

  return (
    <section
      className="dn-glass-elevated dn-stage"
      aria-label={`${activeModuleDef.title} workspace`}
    >
      <div className="dn-stage__header">
        <div className="dn-stage__title-group">
          <div className="dn-stage__title-row">
            <span className="dn-stage__icon">
              <ModuleIcon id={activeModuleDef.id} size={20} />
            </span>
            <div>
              <h1>{activeModuleDef.title}</h1>
            </div>
          </div>
          <p className="dn-stage__subtitle">
            {mode === 'visualize'
              ? activeModuleDef.visualSummary
              : activeModuleDef.mathSummary}
          </p>
        </div>

        <span
          className={[
            'dn-badge',
            mode === 'math' ? 'dn-badge--violet' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {activeModuleDef.order} · {activeModuleDef.formula}
        </span>
      </div>

      <ModuleErrorBoundary
        key={`${activeModuleDef.id}:${mode}:${dimensions.rows}x${dimensions.cols}`}
        moduleId={activeModuleDef.id}
        moduleTitle={activeModuleDef.title}
        mode={mode}
        onSwitchToMath={onSwitchToMath}
      >
        {activeModuleDef.id === 'determinants' ? (
          <DeterminantsModule />
        ) : activeModuleDef.id === 'rank' ? (
          <MatrixRankModule />
        ) : activeModuleDef.id === 'eigen' ? (
          <EigenModule />
        ) : activeModuleDef.id === 'diagonalization' ? (
          <DiagonalizationModule />
        ) : activeModuleDef.id === 'quadraticForms' ? (
          <QuadraticFormsModule />
        ) : activeModuleDef.id === 'toolkit' ? (
          <MatrixToolkitModule />
        ) : (
          <>
            {/* Case 1: Invalid draft cells block computation */}
            {!isMatrixValid && (
              <div className="dn-validation-banner" role="status">
                <span>
                  <strong>Computation Paused:</strong> Resolve highlighted invalid or
                  empty matrix cell(s) above so {activeModuleDef.title} never runs on
                  stale values.
                </span>
              </div>
            )}

            {isBlockedVisual && (
              <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
                <div className="dn-stage__grid-overlay" aria-hidden="true" />
                <div className="dn-stage__placeholder-content">
                  <span className="dn-badge dn-badge--violet">
                    VISUALIZATION SCOPE NOTICE
                  </span>
                  <h2>
                    Geometric Visualization Unavailable for {dimensions.rows}×
                    {dimensions.cols}
                  </h2>
                  <p>
                    Interactive vector-space visualization initially supports square{' '}
                    <code className="dn-mono">2×2</code> (2D) and{' '}
                    <code className="dn-mono">3×3</code> (3D) matrices only. Your
                    current {dimensions.rows}×{dimensions.cols} matrix remains preserved
                    for Mathematical Mode.
                  </p>
                  <div className="dn-stage__placeholder-actions">
                    <GlowingButton variant="primary" onClick={onSwitchToMath}>
                      Switch to Mathematical Mode
                    </GlowingButton>
                    <GlowingButton variant="secondary" onClick={onOpenSizeSelect}>
                      Select 2×2 or 3×3
                    </GlowingButton>
                  </div>
                </div>
              </div>
            )}

            {/* Case 2: Visualize mode with valid 2x2 or 3x3 dimensions */}
            {mode === 'visualize' && capabilities.canVisualize && (
              <div className="dn-stage__canvas-shell">
                <div className="dn-stage__grid-overlay" aria-hidden="true" />
                <div className="dn-stage__placeholder-content">
                  <span className="dn-badge">
                    {capabilities.is2DVisual ? '2D PLANAR STAGE · ℝ²' : '3D SPATIAL STAGE · ℝ³'}
                  </span>
                  <h2>
                    {activeModuleDef.title} —{' '}
                    {capabilities.is2DVisual ? '2D' : '3D'} Visualization Placeholder
                  </h2>
                  <p>
                    This viewport is reserved for the interactive{' '}
                    {capabilities.is2DVisual ? '2×2 planar canvas' : '3×3 orbit stage'}{' '}
                    for <strong>{activeModuleDef.title}</strong>. Matrix state (
                    <code className="dn-mono">
                      {dimensions.rows}×{dimensions.cols}
                    </code>
                    ) stays synchronized when toggling to Mathematical Mode or switching
                    modules.
                  </p>
                  <div className="dn-stage__placeholder-actions">
                    <GlowingButton variant="secondary" onClick={onSwitchToMath}>
                      Inspect Mathematical Mode
                    </GlowingButton>
                  </div>
                </div>
              </div>
            )}

            {/* Case 3: Mathematical mode (supports arbitrary m x n with square-module check) */}
            {mode === 'math' && (
              <div className="dn-math-placeholder-grid">
                <article className="dn-math-standby-card">
                  <span className="dn-math-standby-card__label">
                    {isSquareWarning ? 'Dimension Applicability' : 'Derivation Pipeline'}
                  </span>
                  <h3>
                    {isSquareWarning
                      ? `${activeModuleDef.title} Requires a Square Matrix`
                      : `${activeModuleDef.title} — Mathematical Mode Ready`}
                  </h3>
                  <p>
                    {isSquareWarning
                      ? `The current matrix is ${dimensions.rows}×${dimensions.cols} (rectangular). ${activeModuleDef.title} is defined only for square n×n matrices. Switch to Matrix Rank or Matrix Toolkit, or choose a square dimension.`
                      : `Configured for ${dimensions.rows}×${dimensions.cols} input. Step-by-step symbolic and numeric calculations from the pure math engine will render in this panel once implemented.`}
                  </p>
                </article>

                <article className="dn-math-standby-card">
                  <span className="dn-math-standby-card__label">
                    Matrix &amp; State Sync
                  </span>
                  <h3>Preserved Across Modes &amp; Modules</h3>
                  <p>
                    Your active {dimensions.rows}×{dimensions.cols} matrix is stored
                    centrally and preserved across all six sidebar modules and mode
                    toggles.{' '}
                    {capabilities.canVisualize
                      ? `You can switch back to ${capabilities.is2DVisual ? '2D' : '3D'} Visualize Mode at any time.`
                      : 'Visualization remains disabled outside 2×2 and 3×3.'}
                  </p>
                </article>
              </div>
            )}
          </>
        )}
      </ModuleErrorBoundary>
    </section>
  )
}

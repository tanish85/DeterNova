import { MatrixBracketView } from '../common/MatrixBracketView.jsx'
import './MatrixOverviewPanel.css'

export function MatrixOverviewPanel({
  matrix,
  dimensions,
  capabilities,
  activeModuleDef,
  mode,
  isMatrixValid,
  invalidCount,
}) {
  const shapeLabel = capabilities.isSquare
    ? `Square ${dimensions.rows}×${dimensions.cols}`
    : `Rectangular ${dimensions.rows}×${dimensions.cols}`

  const visualStatus = capabilities.is2DVisual
    ? '2D Enabled'
    : capabilities.is3DVisual
      ? '3D Enabled'
      : 'Math Mode Only'

  return (
    <section
      className="dn-glass dn-overview"
      aria-label="Matrix overview summary"
    >
      <div className="dn-overview__matrix-slot">
        <span className="dn-overview__slot-label">
          {isMatrixValid
            ? `Canonical Matrix A (${dimensions.rows}×${dimensions.cols})`
            : `Last Valid Matrix A (Draft Pending · ${dimensions.rows}×${dimensions.cols})`}
        </span>
        <MatrixBracketView
          matrix={matrix}
          label="A ="
          compact={dimensions.rows >= 4 || dimensions.cols >= 4}
        />
      </div>

      <div className="dn-overview__details">
        <div className="dn-overview__stat">
          <span className="dn-overview__stat-label">Dimensions &amp; Shape</span>
          <span className="dn-overview__stat-value">{shapeLabel}</span>
        </div>

        <div className="dn-overview__stat">
          <span className="dn-overview__stat-label">Input State</span>
          <span
            className={[
              'dn-overview__stat-value',
              isMatrixValid
                ? 'dn-overview__stat-value--positive'
                : 'dn-overview__stat-value--negative',
            ].join(' ')}
          >
            {isMatrixValid
              ? 'Valid & Ready'
              : `Blocked (${invalidCount} invalid)`}
          </span>
        </div>

        <div className="dn-overview__stat">
          <span className="dn-overview__stat-label">Visualization</span>
          <span
            className={[
              'dn-overview__stat-value',
              capabilities.canVisualize
                ? 'dn-overview__stat-value--cyan'
                : 'dn-overview__stat-value--muted',
            ].join(' ')}
          >
            {visualStatus}
          </span>
        </div>

        <div className="dn-overview__stat">
          <span className="dn-overview__stat-label">Active Module · Lens</span>
          <span
            className={[
              'dn-overview__stat-value',
              mode === 'visualize'
                ? 'dn-overview__stat-value--cyan'
                : 'dn-overview__stat-value--violet',
            ].join(' ')}
          >
            {activeModuleDef.shortTitle} ·{' '}
            {mode === 'visualize' ? 'Visual' : 'Math'}
          </span>
        </div>
      </div>
    </section>
  )
}

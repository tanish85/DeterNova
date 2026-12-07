import { MatrixBracketView } from '../common/MatrixBracketView.jsx'
import './MatrixOverviewPanel.css'

export function MatrixOverviewPanel({
  matrix,
  dimensions,
  capabilities,
  activeModuleDef,
  mode,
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
          Active Placeholder Matrix ({dimensions.rows}×{dimensions.cols})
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
          <span className="dn-overview__stat-label">Active Module</span>
          <span className="dn-overview__stat-value">
            {activeModuleDef.title}
          </span>
        </div>

        <div className="dn-overview__stat">
          <span className="dn-overview__stat-label">Current Lens</span>
          <span
            className={[
              'dn-overview__stat-value',
              mode === 'visualize'
                ? 'dn-overview__stat-value--cyan'
                : 'dn-overview__stat-value--violet',
            ].join(' ')}
          >
            {mode === 'visualize' ? 'Visualize Mode' : 'Mathematical Mode'}
          </span>
        </div>
      </div>
    </section>
  )
}

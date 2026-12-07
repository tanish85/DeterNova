import { useEffect, useMemo, useRef, useState } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import {
  formatComplexNumber,
  formatMathNumber,
} from '../../math/numberFormat.js'
import {
  buildEigen2DGeometry,
  buildEigen3DGeometry,
} from '../../visualization/eigenGeometry.js'
import {
  CAMERA_PRESETS,
  DEFAULT_CAMERA_3D,
  ZOOM_BOUNDS,
  clampCamera,
} from '../../visualization/geometry3D.js'
import './EigenModule.css'

const SVG_2D_VIEWPORT = { width: 460, height: 360 }
const SVG_3D_VIEWPORT = { width: 540, height: 420 }

function Eigen2DScene({ matrix, decomposition }) {
  const [showBasis, setShowBasis] = useState(true)
  const [showLines, setShowLines] = useState(true)
  const [showTransformed, setShowTransformed] = useState(true)

  const geom = useMemo(
    () => buildEigen2DGeometry(matrix, decomposition, SVG_2D_VIEWPORT),
    [matrix, decomposition]
  )

  return (
    <div className="dn-eigen-visual__grid">
      <div className="dn-eigen-visual__stage">
        <div className="dn-eigen-visual__toolbar">
          <div className="dn-eigen-actions">
            <button
              type="button"
              className={`dn-eigen-btn${showLines ? ' dn-eigen-btn--active' : ''}`}
              onClick={() => setShowLines((prev) => !prev)}
            >
              Eigenspace Rays
            </button>
            <button
              type="button"
              className={`dn-eigen-btn${showTransformed ? ' dn-eigen-btn--active' : ''}`}
              onClick={() => setShowTransformed((prev) => !prev)}
            >
              Transformed Av
            </button>
            <button
              type="button"
              className={`dn-eigen-btn${showBasis ? ' dn-eigen-btn--active' : ''}`}
              onClick={() => setShowBasis((prev) => !prev)}
            >
              Basis Reference
            </button>
          </div>
          <span className="dn-badge dn-badge--cyan">2D Eigenspace Geometry</span>
        </div>

        <div className="dn-eigen-visual__svg-wrap">
          <svg
            viewBox={`0 0 ${SVG_2D_VIEWPORT.width} ${SVG_2D_VIEWPORT.height}`}
            className="dn-eigen-visual__svg"
            role="img"
            aria-label="2D eigenvector and transformation scaling visualization"
          >
            <defs>
              <marker
                id="eig2d-arrow-slate"
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3.5"
                orient="auto"
              >
                <path d="M0,0.8 L6.5,3.5 L0,6.2 Z" fill="#a1a1aa" />
              </marker>
              {geom.eigenItems.map((item) => (
                <marker
                  key={`mk-${item.id}`}
                  id={`eig2d-arrow-${item.id}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="6.5"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill={item.color} />
                </marker>
              ))}
            </defs>

            {/* Full ℝ² plane tint when m_g = 2 */}
            {geom.isFullPlaneEigenspace ? (
              <rect
                x="0"
                y="0"
                width={SVG_2D_VIEWPORT.width}
                height={SVG_2D_VIEWPORT.height}
                fill="rgba(34, 211, 238, 0.05)"
              />
            ) : null}

            {/* Grid & Coordinate Axes */}
            {geom.gridLines.map((line) => (
              <line
                key={line.id}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={
                  line.isAxis
                    ? 'rgba(245, 245, 245, 0.28)'
                    : 'rgba(255, 255, 255, 0.06)'
                }
                strokeWidth={line.isAxis ? 1.3 : 1}
              />
            ))}

            {geom.ticks.map((tick) => (
              <text
                key={tick.id}
                x={tick.x}
                y={tick.y}
                textAnchor={tick.anchor || 'middle'}
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
              >
                {tick.label}
              </text>
            ))}

            {/* Standard Basis Reference ê1, ê2 & Aê1, Aê2 */}
            {showBasis
              ? geom.basisVectors.map((bv) => (
                  <g key={bv.id}>
                    <line
                      x1={geom.origin.sx}
                      y1={geom.origin.sy}
                      x2={bv.origTip.sx}
                      y2={bv.origTip.sy}
                      stroke="rgba(161, 161, 170, 0.4)"
                      strokeDasharray="3 3"
                      strokeWidth="1.2"
                    />
                    <line
                      x1={geom.origin.sx}
                      y1={geom.origin.sy}
                      x2={bv.transTip.sx}
                      y2={bv.transTip.sy}
                      stroke="rgba(161, 161, 170, 0.65)"
                      strokeWidth="1.5"
                      markerEnd="url(#eig2d-arrow-slate)"
                    />
                    <text
                      x={bv.transTip.sx + 6}
                      y={bv.transTip.sy - 5}
                      fill="#a1a1aa"
                      fontSize="10.5"
                    >
                      {bv.transformedLabel}
                    </text>
                  </g>
                ))
              : null}

            {/* Real Invariant Eigenspace Rays & Vectors */}
            {geom.eigenItems.map((item) => (
              <g key={item.id}>
                {showLines ? (
                  <line
                    x1={item.lineStart.sx}
                    y1={item.lineStart.sy}
                    x2={item.lineEnd.sx}
                    y2={item.lineEnd.sy}
                    stroke={item.color}
                    strokeOpacity="0.32"
                    strokeWidth="1.6"
                    strokeDasharray="6 4"
                  />
                ) : null}

                {/* Original unit eigenvector v */}
                <line
                  x1={geom.origin.sx}
                  y1={geom.origin.sy}
                  x2={item.origTip.sx}
                  y2={item.origTip.sy}
                  stroke={item.color}
                  strokeOpacity="0.85"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                />
                <circle
                  cx={item.origTip.sx}
                  cy={item.origTip.sy}
                  r="3.5"
                  fill={item.color}
                />

                {/* Transformed eigenvector Av = λv */}
                {showTransformed && !item.collapsesToOrigin ? (
                  <line
                    x1={geom.origin.sx}
                    y1={geom.origin.sy}
                    x2={item.transTip.sx}
                    y2={item.transTip.sy}
                    stroke={item.color}
                    strokeWidth="3"
                    markerEnd={`url(#eig2d-arrow-${item.id})`}
                  />
                ) : null}

                <text
                  x={
                    (showTransformed && !item.collapsesToOrigin
                      ? item.transTip.sx
                      : item.origTip.sx) + 8
                  }
                  y={
                    (showTransformed && !item.collapsesToOrigin
                      ? item.transTip.sy
                      : item.origTip.sy) - 7
                  }
                  fill={item.color}
                  fontSize="11.5"
                  fontWeight="600"
                >
                  {showTransformed
                    ? `Av = ${item.lambdaLabel}v`
                    : `v (λ=${item.lambdaLabel})`}
                </text>
              </g>
            ))}

            {/* Origin Point */}
            <circle
              cx={geom.origin.sx}
              cy={geom.origin.sy}
              r="4.5"
              fill="#f5f5f5"
              stroke="#080808"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        <div className="dn-eigen-visual__hint">
          <span>
            {geom.hasComplexEigenvalues
              ? 'Complex conjugate roots: continuous rotation with zero invariant real lines in ℝ²'
              : geom.isFullPlaneEigenspace
                ? 'Uniform scaling: every nonzero vector in ℝ² is an eigenvector'
                : 'Dashed: unit v · Solid arrow: Av = λv along invariant eigenspace line'}
          </span>
          {geom.isNormalized ? (
            <span className="dn-badge dn-badge--warning">
              Display-Normalized Scale
            </span>
          ) : null}
        </div>
      </div>

      {/* Right Column: Geometric Interpretation */}
      <aside className="dn-eigen-panel">
        <div className="dn-eigen-panel__header">
          <h3 className="dn-eigen-panel__title">Geometric Interpretation</h3>
          <span className="dn-badge dn-badge--amber">
            {geom.hasComplexEigenvalues ? 'Complex Pair' : 'Real Eigenspaces'}
          </span>
        </div>

        {geom.hasComplexEigenvalues ? (
          <div className="dn-eigen-note dn-eigen-note--uncertain">
            <strong>No Real Eigenvector Directions in ℝ²:</strong> This matrix has
            complex conjugate eigenvalues (
            {geom.complexEigenEntries.map((c) => c.label).join(', ')}). Every
            real vector rotates out of its original line under A, so complex
            eigenvectors are intentionally not plotted as real arrows.
          </div>
        ) : (
          <div className="dn-eigen-space-list">
            {geom.eigenItems.map((item) => (
              <div key={item.id} className="dn-eigen-space-card">
                <div className="dn-eigen-panel__header">
                  <strong style={{ color: item.color, fontFamily: 'var(--font-mono)' }}>
                    λ = {item.lambdaLabel}
                  </strong>
                  {item.isReversed ? (
                    <span className="dn-badge dn-badge--warning">
                      Direction Reversed (−)
                    </span>
                  ) : item.collapsesToOrigin ? (
                    <span className="dn-badge dn-badge--negative">
                      Collapses to Origin (0)
                    </span>
                  ) : (
                    <span className="dn-badge dn-badge--positive">
                      Scaled by {formatMathNumber(Math.abs(item.lambda), 4)}×
                    </span>
                  )}
                </div>
                <span className="dn-eigen-panel__sub">
                  Unit direction v = [{formatMathNumber(item.unitVec[0], 4)},{' '}
                  {formatMathNumber(item.unitVec[1], 4)}]ᵀ maps onto λv along the
                  same invariant line.
                </span>
              </div>
            ))}
          </div>
        )}

        {geom.isFullPlaneEigenspace ? (
          <div className="dn-eigen-note dn-eigen-note--reliable">
            Since m_g = 2, the entire plane ℝ² is a single 2D eigenspace: any
            direction through the origin stays invariant and scales by{' '}
            <code className="dn-mono">λ = {geom.eigenItems[0]?.lambdaLabel}</code>.
          </div>
        ) : null}
      </aside>
    </div>
  )
}

function Eigen3DScene({ matrix, decomposition }) {
  const [camera, setCamera] = useState(DEFAULT_CAMERA_3D)
  const [showLines, setShowLines] = useState(true)
  const [showTransformed, setShowTransformed] = useState(true)
  const [showInvariantPlane, setShowInvariantPlane] = useState(true)
  const [showUnitCube, setShowUnitCube] = useState(true)
  const [showGrid, setShowGrid] = useState(true)

  const svgRef = useRef(null)
  const dragRef = useRef({ active: false, x: 0, y: 0 })

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return undefined

    const handleWheel = (event) => {
      event.preventDefault()
      const factor = event.deltaY > 0 ? 0.92 : 1.09
      setCamera((prev) => clampCamera({ ...prev, zoom: prev.zoom * factor }))
    }

    svg.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      svg.removeEventListener('wheel', handleWheel)
    }
  }, [])

  const geom = useMemo(
    () => buildEigen3DGeometry(matrix, decomposition, camera, SVG_3D_VIEWPORT),
    [matrix, decomposition, camera]
  )

  const { scene3D } = geom

  const handlePointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { active: true, x: event.clientX, y: event.clientY }
  }

  const handlePointerMove = (event) => {
    if (!dragRef.current.active) return
    const dx = event.clientX - dragRef.current.x
    const dy = event.clientY - dragRef.current.y
    dragRef.current = { active: true, x: event.clientX, y: event.clientY }
    setCamera((prev) =>
      clampCamera({
        ...prev,
        yawDeg: prev.yawDeg + dx * 0.55,
        pitchDeg: prev.pitchDeg + dy * 0.45,
      })
    )
  }

  const handlePointerUp = () => {
    dragRef.current.active = false
  }

  return (
    <div className="dn-eigen-visual__grid">
      <div className="dn-eigen-visual__stage">
        <div className="dn-eigen-visual__toolbar">
          <div className="dn-eigen-actions">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="dn-eigen-btn"
                onClick={() =>
                  setCamera((prev) =>
                    clampCamera({ ...preset, zoom: prev.zoom })
                  )
                }
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              className="dn-eigen-btn"
              onClick={() => setCamera(DEFAULT_CAMERA_3D)}
            >
              Reset View
            </button>
          </div>

          <div className="dn-eigen-actions">
            <button
              type="button"
              className="dn-eigen-btn"
              onClick={() =>
                setCamera((prev) =>
                  clampCamera({
                    ...prev,
                    zoom: Math.max(ZOOM_BOUNDS.min, prev.zoom * 0.85),
                  })
                )
              }
            >
              −
            </button>
            <button
              type="button"
              className="dn-eigen-btn"
              onClick={() =>
                setCamera((prev) =>
                  clampCamera({
                    ...prev,
                    zoom: Math.min(ZOOM_BOUNDS.max, prev.zoom * 1.15),
                  })
                )
              }
            >
              +
            </button>
          </div>
        </div>

        <div className="dn-eigen-visual__toolbar">
          <div className="dn-eigen-actions">
            <button
              type="button"
              className={`dn-eigen-btn${showLines ? ' dn-eigen-btn--active' : ''}`}
              onClick={() => setShowLines((prev) => !prev)}
            >
              Eigenspace Rays
            </button>
            <button
              type="button"
              className={`dn-eigen-btn${showTransformed ? ' dn-eigen-btn--active' : ''}`}
              onClick={() => setShowTransformed((prev) => !prev)}
            >
              Transformed Av
            </button>
            {geom.complexInvariantPlane ? (
              <button
                type="button"
                className={`dn-eigen-btn${showInvariantPlane ? ' dn-eigen-btn--active' : ''}`}
                onClick={() => setShowInvariantPlane((prev) => !prev)}
              >
                Real Invariant Plane
              </button>
            ) : null}
            <button
              type="button"
              className={`dn-eigen-btn${showUnitCube ? ' dn-eigen-btn--active' : ''}`}
              onClick={() => setShowUnitCube((prev) => !prev)}
            >
              Unit Cube
            </button>
            <button
              type="button"
              className={`dn-eigen-btn${showGrid ? ' dn-eigen-btn--active' : ''}`}
              onClick={() => setShowGrid((prev) => !prev)}
            >
              Floor Grid
            </button>
          </div>
          <span className="dn-badge dn-badge--cyan">Interactive 3D Eigen</span>
        </div>

        <div className="dn-eigen-visual__svg-wrap">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_3D_VIEWPORT.width} ${SVG_3D_VIEWPORT.height}`}
            className="dn-eigen-visual__svg dn-eigen-visual__svg--3d"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="img"
            aria-label="3D eigenvector directions and scaling visualization"
          >
            <defs>
              {geom.eigenItems.map((item) => (
                <marker
                  key={`mk3-${item.id}`}
                  id={`eig3d-arrow-${item.id}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="6"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill={item.color} />
                </marker>
              ))}
            </defs>

            {/* XY Floor Grid */}
            {showGrid
              ? scene3D.gridLines.map((gl) => (
                  <line
                    key={gl.id}
                    x1={gl.p1.sx}
                    y1={gl.p1.sy}
                    x2={gl.p2.sx}
                    y2={gl.p2.sy}
                    stroke={
                      gl.isAxisLine
                        ? 'rgba(255,255,255,0.14)'
                        : 'rgba(255,255,255,0.05)'
                    }
                    strokeWidth="1"
                  />
                ))
              : null}

            {/* Axes + Ticks */}
            {scene3D.axes.map((axis) => (
              <g key={axis.id}>
                <line
                  x1={axis.neg.sx}
                  y1={axis.neg.sy}
                  x2={axis.pos.sx}
                  y2={axis.pos.sy}
                  stroke={axis.color}
                  strokeOpacity="0.48"
                  strokeWidth="1.2"
                />
                <text
                  x={axis.labelPos.sx}
                  y={axis.labelPos.sy}
                  fill={axis.color}
                  fontSize="11"
                  fontWeight="600"
                >
                  {axis.label}
                </text>
              </g>
            ))}

            {scene3D.ticks
              .filter((t) => t.showLabel)
              .map((tick) => (
                <text
                  key={tick.id}
                  x={tick.labelX}
                  y={tick.labelY}
                  fill="#71717a"
                  fontSize="9.5"
                  fontFamily="monospace"
                >
                  {tick.label}
                </text>
              ))}

            {/* Reference Unit Cube */}
            {showUnitCube
              ? scene3D.unitEdges.map((edge) => (
                  <line
                    key={edge.id}
                    x1={edge.p1.sx}
                    y1={edge.p1.sy}
                    x2={edge.p2.sx}
                    y2={edge.p2.sy}
                    stroke="rgba(245, 245, 245, 0.18)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                ))
              : null}

            {/* Optional Exact 2D Real Invariant Plane for Complex Conjugate Pair */}
            {showInvariantPlane && geom.complexInvariantPlane ? (
              <g>
                <polygon
                  points={geom.complexInvariantPlane.pointsAttr}
                  fill="rgba(245, 158, 11, 0.12)"
                  stroke="rgba(245, 158, 11, 0.62)"
                  strokeWidth="1.4"
                />
                {geom.complexInvariantPlane.gridLines.map((pl) => (
                  <line
                    key={pl.id}
                    x1={pl.p1.sx}
                    y1={pl.p1.sy}
                    x2={pl.p2.sx}
                    y2={pl.p2.sy}
                    stroke={
                      pl.center
                        ? 'rgba(245, 158, 11, 0.4)'
                        : 'rgba(245, 158, 11, 0.18)'
                    }
                    strokeWidth="0.9"
                  />
                ))}
              </g>
            ) : null}

            {/* Real 3D Eigenspace Rays & Vectors */}
            {geom.eigenItems.map((item) => (
              <g key={item.id}>
                {showLines ? (
                  <line
                    x1={item.lineStart.sx}
                    y1={item.lineStart.sy}
                    x2={item.lineEnd.sx}
                    y2={item.lineEnd.sy}
                    stroke={item.color}
                    strokeOpacity="0.34"
                    strokeWidth="1.6"
                    strokeDasharray="6 4"
                  />
                ) : null}

                {/* Unit Eigenvector v */}
                <line
                  x1={scene3D.origin.sx}
                  y1={scene3D.origin.sy}
                  x2={item.origTip.sx}
                  y2={item.origTip.sy}
                  stroke={item.color}
                  strokeOpacity="0.88"
                  strokeWidth="2.2"
                  strokeDasharray="4 3"
                />
                <circle
                  cx={item.origTip.sx}
                  cy={item.origTip.sy}
                  r="3.4"
                  fill={item.color}
                />

                {/* Transformed Av = λv */}
                {showTransformed && !item.collapsesToOrigin ? (
                  <line
                    x1={scene3D.origin.sx}
                    y1={scene3D.origin.sy}
                    x2={item.transTip.sx}
                    y2={item.transTip.sy}
                    stroke={item.color}
                    strokeWidth="3"
                    markerEnd={`url(#eig3d-arrow-${item.id})`}
                  />
                ) : null}

                <text
                  x={
                    (showTransformed && !item.collapsesToOrigin
                      ? item.transTip.sx
                      : item.origTip.sx) + 8
                  }
                  y={
                    (showTransformed && !item.collapsesToOrigin
                      ? item.transTip.sy
                      : item.origTip.sy) - 7
                  }
                  fill={item.color}
                  fontSize="11.5"
                  fontWeight="600"
                >
                  λ={item.lambdaLabel}
                </text>
              </g>
            ))}

            {/* Origin */}
            <circle
              cx={scene3D.origin.sx}
              cy={scene3D.origin.sy}
              r="4.2"
              fill="#f5f5f5"
              stroke="#080808"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        <div className="dn-eigen-visual__hint">
          <span>Drag to orbit • Scroll to zoom • Dashed: unit v, Solid: Av = λv</span>
          {scene3D.isNormalized ? (
            <span className="dn-badge dn-badge--warning">
              Display-Normalized Scale
            </span>
          ) : null}
        </div>
      </div>

      {/* Right Column: 3D Geometric Summary */}
      <aside className="dn-eigen-panel">
        <div className="dn-eigen-panel__header">
          <h3 className="dn-eigen-panel__title">3D Eigen Geometry</h3>
          <span className="dn-badge dn-badge--amber">
            {geom.eigenItems.length} Real Vec{geom.eigenItems.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="dn-eigen-space-list">
          {geom.eigenItems.map((item) => (
            <div key={item.id} className="dn-eigen-space-card">
              <div className="dn-eigen-panel__header">
                <strong style={{ color: item.color, fontFamily: 'var(--font-mono)' }}>
                  λ = {item.lambdaLabel}
                </strong>
                {item.isReversed ? (
                  <span className="dn-badge dn-badge--warning">Reversed (−)</span>
                ) : item.collapsesToOrigin ? (
                  <span className="dn-badge dn-badge--negative">Collapsed (0)</span>
                ) : (
                  <span className="dn-badge dn-badge--positive">
                    {formatMathNumber(Math.abs(item.lambda), 4)}× Scale
                  </span>
                )}
              </div>
              <span className="dn-eigen-panel__sub">
                v = [{formatMathNumber(item.unitVec[0], 3)},{' '}
                {formatMathNumber(item.unitVec[1], 3)},{' '}
                {formatMathNumber(item.unitVec[2], 3)}]ᵀ
              </span>
            </div>
          ))}
        </div>

        {geom.hasComplexEigenvalues ? (
          <div className="dn-eigen-note dn-eigen-note--uncertain">
            <strong>Complex Conjugate Pair Detected:</strong>{' '}
            {geom.complexEigenEntries.map((c) => formatComplexNumber(c.eigenvalue, 4)).join(', ')}
            . Non-real eigenvalues have no real eigenvector lines in ℝ³; the
            highlighted 2D Amber plane shows the exact real invariant plane{' '}
            <code className="dn-mono">span{'{Re(w), Im(w)}'}</code> rotated and scaled
            within ℝ³.
          </div>
        ) : null}

        {geom.isFullSpaceEigenspace ? (
          <div className="dn-eigen-note dn-eigen-note--reliable">
            Every nonzero vector in ℝ³ lies in this single 3D eigenspace and scales
            uniformly by λ.
          </div>
        ) : null}
      </aside>
    </div>
  )
}

export function EigenVisual({ matrix, decomposition, onSwitchToMath }) {
  const n = decomposition.dimension

  if (n !== 2 && n !== 3) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">
            {n}×{n} VISUAL SCOPE
          </span>
          <h2>2D &amp; 3D Eigenspace Visualization Applies to 2×2 and 3×3</h2>
          <p>
            For 1×1 matrices, eigenvalue scaling acts along a single 1D real
            axis (<code className="dn-mono">Av = a₁₁v</code>). Switch to
            Mathematical Mode to inspect full characteristic equations,
            eigenpairs, and verification residuals.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton
              variant="primary"
              size="sm"
              onClick={onSwitchToMath}
            >
              View Mathematical Derivation
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="dn-eigen-visual">
      {n === 2 ? (
        <Eigen2DScene matrix={matrix} decomposition={decomposition} />
      ) : (
        <Eigen3DScene matrix={matrix} decomposition={decomposition} />
      )}
    </div>
  )
}

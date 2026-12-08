import { useEffect, useMemo, useRef, useState } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { formatMathNumber } from '../../math/numberFormat.js'
import {
  CAMERA_PRESETS,
  DEFAULT_CAMERA_3D,
  ZOOM_BOUNDS,
  clampCamera,
} from '../../visualization/geometry3D.js'
import {
  buildQuadratic2DGeometry,
  buildQuadratic3DGeometry,
} from '../../visualization/quadraticFormGeometry.js'
import './QuadraticFormsModule.css'

const SVG_2D_VIEWPORT = { width: 460, height: 360 }
const SVG_3D_VIEWPORT = { width: 540, height: 420 }

function pointsToPolylineAttr(pts) {
  return pts.map((p) => `${p.sx.toFixed(2)},${p.sy.toFixed(2)}`).join(' ')
}

function Quadratic2DScene({ qfResult }) {
  const [showContours, setShowContours] = useState(true)
  const [showAxes, setShowAxes] = useState(true)
  const [showAsymptotes, setShowAsymptotes] = useState(true)

  const geom = useMemo(
    () => buildQuadratic2DGeometry(qfResult, SVG_2D_VIEWPORT),
    [qfResult]
  )

  return (
    <div className="dn-qf-visual__grid">
      <div className="dn-qf-visual__stage">
        <div className="dn-qf-visual__toolbar">
          <div className="dn-qf-actions">
            <button
              type="button"
              className={`dn-qf-btn${showContours ? ' dn-qf-btn--active' : ''}`}
              onClick={() => setShowContours((prev) => !prev)}
            >
              Level Conics
            </button>
            <button
              type="button"
              className={`dn-qf-btn${showAxes ? ' dn-qf-btn--active' : ''}`}
              onClick={() => setShowAxes((prev) => !prev)}
            >
              Principal Axes P
            </button>
            {geom.asymptotes.length > 0 ? (
              <button
                type="button"
                className={`dn-qf-btn${showAsymptotes ? ' dn-qf-btn--active' : ''}`}
                onClick={() => setShowAsymptotes((prev) => !prev)}
              >
                Zero Contours (Q=0)
              </button>
            ) : null}
          </div>
          <span className="dn-badge dn-badge--amber">{qfResult.label}</span>
        </div>

        <div className="dn-qf-visual__svg-wrap">
          <svg
            viewBox={`0 0 ${SVG_2D_VIEWPORT.width} ${SVG_2D_VIEWPORT.height}`}
            className="dn-qf-visual__svg"
            role="img"
            aria-label={`2D quadratic form level curves for ${qfResult.label}`}
          >
            {geom.gridLines.map((line) => (
              <line
                key={line.id}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={line.isAxis ? 'rgba(245,245,245,0.28)' : 'rgba(255,255,255,0.06)'}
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

            {/* Principal Axes Rotated by P */}
            {showAxes
              ? geom.principalAxes.map((ax) => (
                  <g key={ax.id}>
                    <line
                      x1={ax.negTip.sx}
                      y1={ax.negTip.sy}
                      x2={ax.tip.sx}
                      y2={ax.tip.sy}
                      stroke={ax.color}
                      strokeOpacity="0.45"
                      strokeDasharray="4 4"
                      strokeWidth="1.5"
                    />
                    <text
                      x={ax.tip.sx + 6}
                      y={ax.tip.sy - 6}
                      fill={ax.color}
                      fontSize="10.5"
                      fontWeight="600"
                    >
                      {ax.label}
                    </text>
                  </g>
                ))
              : null}

            {/* Q = 0 Asymptotes or Null Valley */}
            {showAsymptotes
              ? geom.asymptotes.map((asym) => (
                  <line
                    key={asym.id}
                    x1={asym.start.sx}
                    y1={asym.start.sy}
                    x2={asym.end.sx}
                    y2={asym.end.sy}
                    stroke="#f59e0b"
                    strokeOpacity="0.7"
                    strokeDasharray="6 4"
                    strokeWidth="1.6"
                  />
                ))
              : null}

            {/* Conic Level Curves Q(x) = c */}
            {showContours
              ? geom.curves.map((curve) =>
                  curve.closed ? (
                    <polygon
                      key={curve.id}
                      points={pointsToPolylineAttr(curve.svgPoints)}
                      fill="none"
                      stroke={curve.color}
                      strokeOpacity="0.88"
                      strokeWidth="2"
                    />
                  ) : (
                    <polyline
                      key={curve.id}
                      points={pointsToPolylineAttr(curve.svgPoints)}
                      fill="none"
                      stroke={curve.color}
                      strokeOpacity="0.9"
                      strokeWidth="2.1"
                    />
                  )
                )
              : null}

            <circle cx={geom.origin.sx} cy={geom.origin.sy} r="4" fill="#f5f5f5" />
          </svg>
        </div>

        <div className="dn-qf-visual__hint">
          <span>
            {qfResult.classification === 'indefinite'
              ? 'Cyan: Q > 0 branches · Coral: Q < 0 branches · Amber dashed: Q = 0 asymptotes'
              : geom.isBounded
                ? 'Concentric rotated ellipses along principal axes q₁, q₂'
                : 'Parallel level lines perpendicular to nonzero axis; null axis has zero curvature'}
          </span>
        </div>
      </div>

      <aside className="dn-qf-panel">
        <div className="dn-qf-panel__header">
          <h3 className="dn-qf-panel__title">Conic Geometry</h3>
          <span className="dn-badge dn-badge--cyan">
            {geom.isBounded ? 'Bounded Ellipses' : 'Unbounded / Flat'}
          </span>
        </div>

        <p className="dn-qf-panel__sub">{qfResult.description}</p>

        <div className="dn-qf-meta-list">
          <div className="dn-qf-meta-row">
            <span>Principal Form</span>
            <strong>{qfResult.expressionPrincipalAxes}</strong>
          </div>
          <div className="dn-qf-meta-row">
            <span>Axis Rotation θ</span>
            <strong>{formatMathNumber(qfResult.rotationAngleDeg, 4)}°</strong>
          </div>
          <div className="dn-qf-meta-row">
            <span>Inertia (n₊, n₋, n₀)</span>
            <strong>{qfResult.signature}</strong>
          </div>
        </div>
      </aside>
    </div>
  )
}

function Quadratic3DScene({ qfResult }) {
  const [camera, setCamera] = useState(DEFAULT_CAMERA_3D)
  const [showSurface, setShowSurface] = useState(true)
  const [showPrincipalAxes, setShowPrincipalAxes] = useState(true)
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
    return () => svg.removeEventListener('wheel', handleWheel)
  }, [])

  const geom = useMemo(
    () => buildQuadratic3DGeometry(qfResult, camera, SVG_3D_VIEWPORT),
    [qfResult, camera]
  )

  const { scene3D } = geom

  return (
    <div className="dn-qf-visual__grid">
      <div className="dn-qf-visual__stage">
        <div className="dn-qf-visual__toolbar">
          <div className="dn-qf-actions">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="dn-qf-btn"
                onClick={() =>
                  setCamera((prev) => clampCamera({ ...preset, zoom: prev.zoom }))
                }
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              className="dn-qf-btn"
              onClick={() => setCamera(DEFAULT_CAMERA_3D)}
            >
              Reset View
            </button>
          </div>
          <div className="dn-qf-actions">
            <button
              type="button"
              className="dn-qf-btn"
              onClick={() =>
                setCamera((prev) =>
                  clampCamera({ ...prev, zoom: Math.max(ZOOM_BOUNDS.min, prev.zoom * 0.85) })
                )
              }
            >
              −
            </button>
            <button
              type="button"
              className="dn-qf-btn"
              onClick={() =>
                setCamera((prev) =>
                  clampCamera({ ...prev, zoom: Math.min(ZOOM_BOUNDS.max, prev.zoom * 1.15) })
                )
              }
            >
              +
            </button>
          </div>
        </div>

        <div className="dn-qf-visual__toolbar">
          <div className="dn-qf-actions">
            <button
              type="button"
              className={`dn-qf-btn${showSurface ? ' dn-qf-btn--active' : ''}`}
              onClick={() => setShowSurface((prev) => !prev)}
            >
              Level Surface
            </button>
            <button
              type="button"
              className={`dn-qf-btn${showPrincipalAxes ? ' dn-qf-btn--active' : ''}`}
              onClick={() => setShowPrincipalAxes((prev) => !prev)}
            >
              Principal Axes
            </button>
            <button
              type="button"
              className={`dn-qf-btn${showGrid ? ' dn-qf-btn--active' : ''}`}
              onClick={() => setShowGrid((prev) => !prev)}
            >
              Floor Grid
            </button>
          </div>
          <span className="dn-badge dn-badge--amber">{qfResult.label}</span>
        </div>

        <div className="dn-qf-visual__svg-wrap">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_3D_VIEWPORT.width} ${SVG_3D_VIEWPORT.height}`}
            className="dn-qf-visual__svg dn-qf-visual__svg--3d"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId)
              dragRef.current = { active: true, x: e.clientX, y: e.clientY }
            }}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return
              const dx = e.clientX - dragRef.current.x
              const dy = e.clientY - dragRef.current.y
              dragRef.current = { active: true, x: e.clientX, y: e.clientY }
              setCamera((prev) =>
                clampCamera({ ...prev, yawDeg: prev.yawDeg + dx * 0.55, pitchDeg: prev.pitchDeg + dy * 0.45 })
              )
            }}
            onPointerUp={() => {
              dragRef.current.active = false
            }}
            onPointerCancel={() => {
              dragRef.current.active = false
            }}
            role="img"
            aria-label={geom.surfaceLabel}
          >
            {showGrid
              ? scene3D.gridLines.map((gl) => (
                  <line
                    key={gl.id}
                    x1={gl.x1}
                    y1={gl.y1}
                    x2={gl.x2}
                    y2={gl.y2}
                    stroke={gl.isMajor ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)'}
                    strokeWidth={gl.isMajor ? 1.15 : 0.9}
                  />
                ))
              : null}

            {scene3D.axes.map((axis) => (
              <g key={axis.id}>
                <line
                  x1={axis.neg.sx}
                  y1={axis.neg.sy}
                  x2={axis.pos.sx}
                  y2={axis.pos.sy}
                  stroke={axis.color}
                  strokeOpacity="0.4"
                  strokeWidth="1.1"
                />
                <text x={axis.labelPos.sx} y={axis.labelPos.sy} fill={axis.color} fontSize="10.5">
                  {axis.label}
                </text>
              </g>
            ))}

            {/* Depth-sorted Quadratic Surface Mesh */}
            {showSurface
              ? geom.faces.map((face) => (
                  <polygon
                    key={face.id}
                    points={face.pointsAttr}
                    fill={face.fillColor}
                    fillOpacity={face.fillOpacity}
                    stroke={face.strokeColor}
                    strokeOpacity={face.strokeOpacity}
                    strokeWidth="0.85"
                  />
                ))
              : null}

            {/* Orthogonal Principal Axes q₁, q₂, q₃ */}
            {showPrincipalAxes
              ? geom.principalAxes.map((ax) => (
                  <g key={ax.id}>
                    <line
                      x1={ax.neg.sx}
                      y1={ax.neg.sy}
                      x2={ax.pos.sx}
                      y2={ax.pos.sy}
                      stroke={ax.color}
                      strokeWidth="2"
                      strokeDasharray="5 3"
                    />
                    <text
                      x={ax.pos.sx + 6}
                      y={ax.pos.sy - 6}
                      fill={ax.color}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {ax.label}
                    </text>
                  </g>
                ))
              : null}

            <circle cx={scene3D.origin.sx} cy={scene3D.origin.sy} r="4.2" fill="#f5f5f5" />
          </svg>
        </div>

        <div className="dn-qf-visual__hint">
          <span>Drag to orbit • Scroll to zoom • {geom.surfaceLabel}</span>
        </div>
      </div>

      <aside className="dn-qf-panel">
        <div className="dn-qf-panel__header">
          <h3 className="dn-qf-panel__title">3D Level Surface</h3>
          <span className={`dn-badge ${geom.isBounded ? 'dn-badge--positive' : 'dn-badge--warning'}`}>
            {geom.isBounded ? 'Bounded Closed' : 'Unbounded / Open'}
          </span>
        </div>

        <p className="dn-qf-panel__sub">{qfResult.description}</p>

        {!geom.isBounded ? (
          <div className="dn-qf-note dn-qf-note--uncertain">
            <strong>Open Surface Window:</strong> Because eigenvalues include zero
            or mixed signs, the true quadratic level surface Q(x) = c extends
            indefinitely. The mesh displays a finite local window aligned to the
            orthogonal principal axes q₁, q₂, q₃.
          </div>
        ) : null}

        <div className="dn-qf-meta-list">
          <div className="dn-qf-meta-row">
            <span>Principal Form</span>
            <strong>{qfResult.expressionPrincipalAxes}</strong>
          </div>
          <div className="dn-qf-meta-row">
            <span>Inertia (n₊, n₋, n₀)</span>
            <strong>{qfResult.signature}</strong>
          </div>
        </div>
      </aside>
    </div>
  )
}

export function QuadraticFormsVisual({ qfResult, onSwitchToMath }) {
  const n = qfResult.dimension
  if (n !== 2 && n !== 3) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">1×1 PARABOLA SCOPE</span>
          <h2>2D &amp; 3D Level Surface Visualization Applies to 2×2 and 3×3</h2>
          <p>
            For 1×1, <code className="dn-mono">Q(x) = a₁₁ x₁²</code> represents a
            1D parabola opening upward, downward, or flat. Inspect complete
            classification in Mathematical Mode.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton variant="primary" size="sm" onClick={onSwitchToMath}>
              View Mathematical Derivation
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="dn-qf-visual">
      {n === 2 ? (
        <Quadratic2DScene qfResult={qfResult} />
      ) : (
        <Quadratic3DScene qfResult={qfResult} />
      )}
    </div>
  )
}

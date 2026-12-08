import { useEffect, useMemo, useRef, useState } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { formatMathNumber } from '../../math/numberFormat.js'
import {
  buildDiagonalization2DGeometry,
  buildDiagonalization3DGeometry,
} from '../../visualization/diagonalizationGeometry.js'
import {
  CAMERA_PRESETS,
  DEFAULT_CAMERA_3D,
  ZOOM_BOUNDS,
  clampCamera,
} from '../../visualization/geometry3D.js'
import './DiagonalizationModule.css'

const SVG_2D_VIEWPORT = { width: 460, height: 360 }
const SVG_3D_VIEWPORT = { width: 540, height: 420 }

function Diag2DScene({ matrix, diagResult }) {
  const [stage, setStage] = useState('reconstruct')
  const geom = useMemo(
    () => buildDiagonalization2DGeometry(matrix, diagResult, SVG_2D_VIEWPORT),
    [matrix, diagResult]
  )

  return (
    <div className="dn-diag-visual__grid">
      <div className="dn-diag-visual__stage">
        <div className="dn-diag-visual__toolbar">
          <div className="dn-diag-actions">
            <button
              type="button"
              className={`dn-diag-btn${stage === 'basis-p' ? ' dn-diag-btn--active' : ''}`}
              disabled={!geom.isRealDiagonalizable}
              onClick={() => setStage('basis-p')}
            >
              1. Eigenbasis P
            </button>
            <button
              type="button"
              className={`dn-diag-btn${stage === 'scale-d' ? ' dn-diag-btn--active' : ''}`}
              disabled={!geom.isRealDiagonalizable}
              onClick={() => setStage('scale-d')}
            >
              2. Scale by D
            </button>
            <button
              type="button"
              className={`dn-diag-btn${stage === 'reconstruct' ? ' dn-diag-btn--active' : ''}`}
              disabled={!geom.isRealDiagonalizable}
              onClick={() => setStage('reconstruct')}
            >
              3. Restore PDP⁻¹x
            </button>
          </div>
          <span className="dn-badge dn-badge--cyan">2D Basis Change</span>
        </div>

        <div className="dn-diag-visual__svg-wrap">
          <svg
            viewBox={`0 0 ${SVG_2D_VIEWPORT.width} ${SVG_2D_VIEWPORT.height}`}
            className="dn-diag-visual__svg"
            role="img"
            aria-label="2D diagonalization coordinate basis transformation visualization"
          >
            <defs>
              <marker id="diag-arr-cyan" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="#22d3ee" />
              </marker>
              <marker id="diag-arr-amber" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="#f59e0b" />
              </marker>
              <marker id="diag-arr-green" markerWidth="8" markerHeight="8" refX="6.5" refY="4" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="#22c55e" />
              </marker>
              <marker id="diag-arr-white" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
                <path d="M0,1 L6.5,3.5 L0,6 Z" fill="#f5f5f5" />
              </marker>
            </defs>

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

            {/* Standard Basis ê1, ê2 */}
            {geom.standardBasis.map((sb) => (
              <g key={sb.id}>
                <line
                  x1={geom.origin.sx}
                  y1={geom.origin.sy}
                  x2={sb.tip.sx}
                  y2={sb.tip.sy}
                  stroke="rgba(161, 161, 170, 0.45)"
                  strokeDasharray="3 3"
                  strokeWidth="1.4"
                />
                <text x={sb.tip.sx + 5} y={sb.tip.sy - 5} fill="#71717a" fontSize="10.5">
                  {sb.label}
                </text>
              </g>
            ))}

            {/* Eigenbasis P & Scaled D */}
            {geom.isRealDiagonalizable
              ? geom.eigenBasis.map((eb, idx) => (
                  <g key={eb.id}>
                    <line
                      x1={eb.lineStart.sx}
                      y1={eb.lineStart.sy}
                      x2={eb.lineEnd.sx}
                      y2={eb.lineEnd.sy}
                      stroke={eb.color}
                      strokeOpacity="0.28"
                      strokeDasharray="5 4"
                      strokeWidth="1.4"
                    />
                    <line
                      x1={geom.origin.sx}
                      y1={geom.origin.sy}
                      x2={eb.unitTip.sx}
                      y2={eb.unitTip.sy}
                      stroke={eb.color}
                      strokeWidth="2.2"
                      markerEnd={idx === 0 ? 'url(#diag-arr-cyan)' : 'url(#diag-arr-amber)'}
                    />
                    {stage !== 'basis-p' ? (
                      <line
                        x1={geom.origin.sx}
                        y1={geom.origin.sy}
                        x2={eb.scaledTip.sx}
                        y2={eb.scaledTip.sy}
                        stroke={eb.color}
                        strokeOpacity="0.85"
                        strokeWidth="3"
                        markerEnd={idx === 0 ? 'url(#diag-arr-cyan)' : 'url(#diag-arr-amber)'}
                      />
                    ) : null}
                    <text
                      x={(stage === 'basis-p' ? eb.unitTip.sx : eb.scaledTip.sx) + 7}
                      y={(stage === 'basis-p' ? eb.unitTip.sy : eb.scaledTip.sy) - 6}
                      fill={eb.color}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {stage === 'basis-p' ? eb.label : eb.scaledLabel}
                    </text>
                  </g>
                ))
              : null}

            {/* Sample Probe Vector x & Action PDP⁻¹x */}
            {geom.isRealDiagonalizable && geom.probe ? (
              <g>
                <line
                  x1={geom.origin.sx}
                  y1={geom.origin.sy}
                  x2={geom.probe.xTip.sx}
                  y2={geom.probe.xTip.sy}
                  stroke="#f5f5f5"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  markerEnd="url(#diag-arr-white)"
                />
                <text
                  x={geom.probe.xTip.sx + 7}
                  y={geom.probe.xTip.sy + 12}
                  fill="#f5f5f5"
                  fontSize="11"
                >
                  x = Py
                </text>

                {stage === 'reconstruct' ? (
                  <>
                    <line
                      x1={geom.origin.sx}
                      y1={geom.origin.sy}
                      x2={geom.probe.axTip.sx}
                      y2={geom.probe.axTip.sy}
                      stroke="#22c55e"
                      strokeWidth="2.8"
                      markerEnd="url(#diag-arr-green)"
                    />
                    <text
                      x={geom.probe.axTip.sx + 8}
                      y={geom.probe.axTip.sy - 8}
                      fill="#22c55e"
                      fontSize="11.5"
                      fontWeight="700"
                    >
                      Ax = PDP⁻¹x
                    </text>
                  </>
                ) : null}
              </g>
            ) : null}

            <circle
              cx={geom.origin.sx}
              cy={geom.origin.sy}
              r="4.2"
              fill="#f5f5f5"
              stroke="#080808"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        <div className="dn-diag-visual__hint">
          <span>
            {geom.isRealDiagonalizable
              ? 'Step through P → D → PDP⁻¹ to see how diagonal scaling along eigenvectors matches Ax'
              : 'Real eigenbasis visualization unavailable when matrix is defective or complex-only'}
          </span>
        </div>
      </div>

      <aside className="dn-diag-panel">
        <div className="dn-diag-panel__header">
          <h3 className="dn-diag-panel__title">Coordinate Change Insight</h3>
          <span className="dn-badge dn-badge--amber">
            {geom.isRealDiagonalizable ? 'Real Basis P' : 'Non-Real / Defective'}
          </span>
        </div>

        {!geom.isRealDiagonalizable ? (
          <div className="dn-diag-note dn-diag-note--uncertain">
            <strong>Real Basis Visualization Unavailable:</strong>{' '}
            {diagResult.reason} Fake real eigenbasis axes are never fabricated.
          </div>
        ) : (
          <div className="dn-diag-meta-list">
            <p className="dn-diag-panel__sub">
              In standard coordinates, matrix A mixes axes; in eigenvector coordinates{' '}
              <code className="dn-mono">y = P⁻¹x</code>, A simply scales component{' '}
              <code className="dn-mono">y₁</code> by{' '}
              <code className="dn-mono">λ₁</code> and{' '}
              <code className="dn-mono">y₂</code> by{' '}
              <code className="dn-mono">λ₂</code>.
            </p>
            {geom.eigenBasis.map((eb) => (
              <div key={eb.id} className="dn-diag-meta-row">
                <span style={{ color: eb.color }}>{eb.label} Scale (D)</span>
                <strong>λ = {formatMathNumber(eb.lambda, 4)}</strong>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  )
}

function Diag3DScene({ matrix, diagResult }) {
  const [camera, setCamera] = useState(DEFAULT_CAMERA_3D)
  const [showScaled, setShowScaled] = useState(true)
  const [showProbe, setShowProbe] = useState(true)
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
    () => buildDiagonalization3DGeometry(matrix, diagResult, camera, SVG_3D_VIEWPORT),
    [matrix, diagResult, camera]
  )

  const { scene3D } = geom

  return (
    <div className="dn-diag-visual__grid">
      <div className="dn-diag-visual__stage">
        <div className="dn-diag-visual__toolbar">
          <div className="dn-diag-actions">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="dn-diag-btn"
                onClick={() =>
                  setCamera((prev) => clampCamera({ ...preset, zoom: prev.zoom }))
                }
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              className="dn-diag-btn"
              onClick={() => setCamera(DEFAULT_CAMERA_3D)}
            >
              Reset View
            </button>
          </div>
          <div className="dn-diag-actions">
            <button
              type="button"
              className="dn-diag-btn"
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
              className="dn-diag-btn"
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

        <div className="dn-diag-visual__toolbar">
          <div className="dn-diag-actions">
            <button
              type="button"
              className={`dn-diag-btn${showScaled ? ' dn-diag-btn--active' : ''}`}
              disabled={!geom.isRealDiagonalizable}
              onClick={() => setShowScaled((prev) => !prev)}
            >
              Scaled D·P
            </button>
            <button
              type="button"
              className={`dn-diag-btn${showProbe ? ' dn-diag-btn--active' : ''}`}
              disabled={!geom.isRealDiagonalizable}
              onClick={() => setShowProbe((prev) => !prev)}
            >
              Probe Ax = PDP⁻¹x
            </button>
          </div>
          <span className="dn-badge dn-badge--cyan">3D Basis Frame</span>
        </div>

        <div className="dn-diag-visual__svg-wrap">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_3D_VIEWPORT.width} ${SVG_3D_VIEWPORT.height}`}
            className="dn-diag-visual__svg dn-diag-visual__svg--3d"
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
            aria-label="3D diagonalization eigenbasis and scaling scene"
          >
            {scene3D.gridLines.map((gl) => (
              <line
                key={gl.id}
                x1={gl.x1}
                y1={gl.y1}
                x2={gl.x2}
                y2={gl.y2}
                stroke={gl.isMajor ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)'}
                strokeWidth={gl.isMajor ? 1.15 : 0.9}
              />
            ))}

            {scene3D.unitEdges.map((edge) => (
              <line
                key={edge.id}
                x1={edge.x1}
                y1={edge.y1}
                x2={edge.x2}
                y2={edge.y2}
                stroke="rgba(245, 245, 245, 0.16)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            ))}

            {scene3D.axes.map((axis) => (
              <g key={axis.id}>
                <line
                  x1={axis.neg.sx}
                  y1={axis.neg.sy}
                  x2={axis.pos.sx}
                  y2={axis.pos.sy}
                  stroke={axis.color}
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
                <text x={axis.labelPos.sx} y={axis.labelPos.sy} fill={axis.color} fontSize="11">
                  {axis.label}
                </text>
              </g>
            ))}

            {geom.isRealDiagonalizable
              ? geom.eigenBasis.map((eb) => (
                  <g key={eb.id}>
                    <line
                      x1={eb.lineStart.sx}
                      y1={eb.lineStart.sy}
                      x2={eb.lineEnd.sx}
                      y2={eb.lineEnd.sy}
                      stroke={eb.color}
                      strokeOpacity="0.3"
                      strokeDasharray="5 4"
                      strokeWidth="1.4"
                    />
                    <line
                      x1={scene3D.origin.sx}
                      y1={scene3D.origin.sy}
                      x2={eb.unitTip.sx}
                      y2={eb.unitTip.sy}
                      stroke={eb.color}
                      strokeDasharray="4 3"
                      strokeWidth="2"
                    />
                    {showScaled ? (
                      <line
                        x1={scene3D.origin.sx}
                        y1={scene3D.origin.sy}
                        x2={eb.scaledTip.sx}
                        y2={eb.scaledTip.sy}
                        stroke={eb.color}
                        strokeWidth="2.8"
                      />
                    ) : null}
                    <text
                      x={(showScaled ? eb.scaledTip.sx : eb.unitTip.sx) + 7}
                      y={(showScaled ? eb.scaledTip.sy : eb.unitTip.sy) - 6}
                      fill={eb.color}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {showScaled ? eb.scaledLabel : eb.label}
                    </text>
                  </g>
                ))
              : null}

            {geom.isRealDiagonalizable && showProbe && geom.probe ? (
              <g>
                <line
                  x1={scene3D.origin.sx}
                  y1={scene3D.origin.sy}
                  x2={geom.probe.xTip.sx}
                  y2={geom.probe.xTip.sy}
                  stroke="#f5f5f5"
                  strokeDasharray="3 3"
                  strokeWidth="2"
                />
                <line
                  x1={scene3D.origin.sx}
                  y1={scene3D.origin.sy}
                  x2={geom.probe.axTip.sx}
                  y2={geom.probe.axTip.sy}
                  stroke="#22c55e"
                  strokeWidth="2.8"
                />
                <text x={geom.probe.axTip.sx + 7} y={geom.probe.axTip.sy - 6} fill="#22c55e" fontSize="11">
                  PDP⁻¹x
                </text>
              </g>
            ) : null}

            <circle cx={scene3D.origin.sx} cy={scene3D.origin.sy} r="4.2" fill="#f5f5f5" />
          </svg>
        </div>

        <div className="dn-diag-visual__hint">
          <span>Drag to orbit • Scroll to zoom</span>
        </div>
      </div>

      <aside className="dn-diag-panel">
        <div className="dn-diag-panel__header">
          <h3 className="dn-diag-panel__title">3D Spectral Action</h3>
          <span className="dn-badge dn-badge--amber">
            {geom.isRealDiagonalizable ? 'Full Real Eigenbasis' : 'Not Real Diag.'}
          </span>
        </div>

        {!geom.isRealDiagonalizable ? (
          <div className="dn-diag-note dn-diag-note--uncertain">
            {diagResult.reason}
          </div>
        ) : (
          <div className="dn-diag-meta-list">
            {geom.eigenBasis.map((eb) => (
              <div key={eb.id} className="dn-diag-meta-row">
                <span style={{ color: eb.color }}>{eb.label} (Axis Stretch)</span>
                <strong>λ = {formatMathNumber(eb.lambda, 4)}</strong>
              </div>
            ))}
          </div>
        )}
      </aside>
    </div>
  )
}

export function DiagonalizationVisual({ matrix, diagResult, onSwitchToMath }) {
  const n = diagResult.dimension
  if (n !== 2 && n !== 3) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">1×1 SCOPE</span>
          <h2>2D &amp; 3D Basis Visualization Requires 2×2 or 3×3</h2>
          <p>
            For 1×1 matrices, <code className="dn-mono">P = [1]</code> and{' '}
            <code className="dn-mono">D = [a₁₁]</code> are trivial scalars.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton variant="primary" size="sm" onClick={onSwitchToMath}>
              View Mathematical Mode
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="dn-diag-visual">
      {n === 2 ? (
        <Diag2DScene matrix={matrix} diagResult={diagResult} />
      ) : (
        <Diag3DScene matrix={matrix} diagResult={diagResult} />
      )}
    </div>
  )
}

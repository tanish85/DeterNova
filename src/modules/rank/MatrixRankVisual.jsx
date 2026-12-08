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
  buildRank2DGeometry,
  buildRank3DGeometry,
} from '../../visualization/rankGeometry.js'
import './MatrixRank.css'

const SVG_2D_VIEWPORT = { width: 460, height: 360 }
const SVG_3D_VIEWPORT = { width: 540, height: 420 }

function pointsToAttr(pts) {
  return pts.map((p) => `${p.sx.toFixed(2)},${p.sy.toFixed(2)}`).join(' ')
}

function Rank2DScene({ matrix, rankResult }) {
  const [showUnitSquare, setShowUnitSquare] = useState(true)
  const [showSpanGeometry, setShowSpanGeometry] = useState(true)
  const [showBasisVectors, setShowBasisVectors] = useState(true)

  const geom = useMemo(
    () => buildRank2DGeometry(matrix, rankResult, SVG_2D_VIEWPORT),
    [matrix, rankResult]
  )

  return (
    <div className="dn-rank-visual__grid">
      <div className="dn-rank-visual__stage">
        <div className="dn-rank-visual__toolbar">
          <div className="dn-rank-step-actions">
            <button
              type="button"
              className={`dn-rank-btn${showUnitSquare ? ' dn-rank-btn--active' : ''}`}
              onClick={() => setShowUnitSquare((prev) => !prev)}
            >
              Unit Square
            </button>
            <button
              type="button"
              className={`dn-rank-btn${showSpanGeometry ? ' dn-rank-btn--active' : ''}`}
              onClick={() => setShowSpanGeometry((prev) => !prev)}
            >
              Column Span
            </button>
            <button
              type="button"
              className={`dn-rank-btn${showBasisVectors ? ' dn-rank-btn--active' : ''}`}
              onClick={() => setShowBasisVectors((prev) => !prev)}
            >
              Basis Vectors
            </button>
          </div>
          <span className="dn-badge dn-badge--cyan">2D Plane Projection</span>
        </div>

        <div className="dn-rank-visual__svg-wrap">
          <svg
            viewBox={`0 0 ${SVG_2D_VIEWPORT.width} ${SVG_2D_VIEWPORT.height}`}
            className="dn-rank-visual__svg"
            role="img"
            aria-label={geom.title}
          >
            <defs>
              <marker
                id="rank2d-arrow-cyan"
                markerWidth="8"
                markerHeight="8"
                refX="6.5"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="#22d3ee" />
              </marker>
              <marker
                id="rank2d-arrow-amber"
                markerWidth="8"
                markerHeight="8"
                refX="6.5"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="#f59e0b" />
              </marker>
            </defs>

            {/* Grid & Axes */}
            {geom.gridLines.map((line) => (
              <line
                key={line.id}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={line.isAxis ? 'rgba(245, 245, 245, 0.28)' : 'rgba(255, 255, 255, 0.06)'}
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

            {/* Reference Unit Square */}
            {showUnitSquare ? (
              <polygon
                points={pointsToAttr(geom.unitSquare)}
                fill="rgba(255, 255, 255, 0.03)"
                stroke="rgba(245, 245, 245, 0.25)"
                strokeDasharray="4 4"
                strokeWidth="1.2"
              />
            ) : null}

            {/* Rank-Dependent Column Span */}
            {showSpanGeometry && geom.showPolygonFill ? (
              <polygon
                points={pointsToAttr(geom.parallelogram)}
                fill="rgba(34, 211, 238, 0.16)"
                stroke="rgba(34, 211, 238, 0.72)"
                strokeWidth="1.8"
              />
            ) : null}

            {showSpanGeometry && geom.showLineSpan && geom.lineSpan ? (
              <line
                x1={geom.lineSpan.start.sx}
                y1={geom.lineSpan.start.sy}
                x2={geom.lineSpan.end.sx}
                y2={geom.lineSpan.end.sy}
                stroke="rgba(34, 211, 238, 0.78)"
                strokeWidth="2.4"
                strokeDasharray="6 4"
              />
            ) : null}

            {/* Basis Vectors */}
            {showBasisVectors
              ? geom.basisItems.map((item) =>
                  item.isZero ? null : (
                    <g key={item.id}>
                      <line
                        x1={geom.origin.sx}
                        y1={geom.origin.sy}
                        x2={item.tip.sx}
                        y2={item.tip.sy}
                        stroke={item.color}
                        strokeWidth={item.isPivotCol ? 2.8 : 2}
                        strokeOpacity={item.isPivotCol ? 1 : 0.75}
                        markerEnd={
                          item.id === 'e1'
                            ? 'url(#rank2d-arrow-cyan)'
                            : 'url(#rank2d-arrow-amber)'
                        }
                      />
                      <text
                        x={item.tip.sx + 8}
                        y={item.tip.sy - 6}
                        fill={item.color}
                        fontSize="12"
                        fontWeight="600"
                      >
                        {item.label}
                      </text>
                    </g>
                  )
                )
              : null}

            {/* Origin Marker */}
            <circle
              cx={geom.origin.sx}
              cy={geom.origin.sy}
              r={geom.showOriginCollapse ? 7.5 : 4.2}
              fill={geom.showOriginCollapse ? '#fb7185' : '#f5f5f5'}
              stroke="#080808"
              strokeWidth="1.6"
            />
          </svg>
        </div>

        <div className="dn-rank-visual__hint">
          <span>{geom.title}</span>
          {geom.isNormalized ? (
            <span className="dn-badge dn-badge--warning">
              Display-Normalized Scale
            </span>
          ) : null}
        </div>
      </div>

      {/* Geometric Interpretation Column */}
      <aside className="dn-rank-panel">
        <div className="dn-rank-panel__header">
          <h3 className="dn-rank-panel__title">Geometric Meaning</h3>
          <span className="dn-badge dn-badge--cyan">Rank {geom.rank}</span>
        </div>

        <p className="dn-rank-panel__sub">{geom.subtitle}</p>

        <div className="dn-rank-meta-list">
          <div className="dn-rank-meta-row">
            <span>Column Space dim(Col A)</span>
            <strong>{geom.rank}D Subspace</strong>
          </div>
          <div className="dn-rank-meta-row">
            <span>Null Space dim(Null A)</span>
            <strong>{geom.nullity}D Subspace</strong>
          </div>
          {geom.basisItems.map((item) => (
            <div key={item.id} className="dn-rank-meta-row">
              <span>
                {item.label} ({item.isPivotCol ? 'Pivot' : 'Dependent'})
              </span>
              <strong>
                [{formatMathNumber(item.raw[0], 4)}, {formatMathNumber(item.raw[1], 4)}]
              </strong>
            </div>
          ))}
        </div>

        {geom.isNormalized ? (
          <div className="dn-rank-note dn-rank-note--uncertain">
            Vector lengths were proportionally normalized for viewport clarity while
            preserving exact angles, collinearity, and subspace dimension.
          </div>
        ) : null}
      </aside>
    </div>
  )
}

function Rank3DScene({ matrix, rankResult }) {
  const [camera, setCamera] = useState(DEFAULT_CAMERA_3D)
  const [showUnitCube, setShowUnitCube] = useState(true)
  const [showSpanGeometry, setShowSpanGeometry] = useState(true)
  const [showBasisVectors, setShowBasisVectors] = useState(true)
  const [showGrid, setShowGrid] = useState(true)

  const svgRef = useRef(null)
  const dragRef = useRef({ active: false, x: 0, y: 0 })

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return undefined

    const handleWheel = (event) => {
      event.preventDefault()
      const factor = event.deltaY > 0 ? 0.92 : 1.09
      setCamera((prev) =>
        clampCamera({ ...prev, zoom: prev.zoom * factor })
      )
    }

    svg.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      svg.removeEventListener('wheel', handleWheel)
    }
  }, [])

  const geom = useMemo(
    () => buildRank3DGeometry(matrix, rankResult, camera, SVG_3D_VIEWPORT),
    [matrix, rankResult, camera]
  )

  const { scene3D } = geom

  const handlePointerDown = (event) => {
    event.currentTarget.setPointerCapture?.(event.pointerId)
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
    <div className="dn-rank-visual__grid">
      <div className="dn-rank-visual__stage">
        <div className="dn-rank-visual__toolbar">
          <div className="dn-rank-step-actions">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="dn-rank-btn"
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
              className="dn-rank-btn"
              onClick={() => setCamera(DEFAULT_CAMERA_3D)}
            >
              Reset View
            </button>
          </div>

          <div className="dn-rank-step-actions">
            <button
              type="button"
              className="dn-rank-btn"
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
              className="dn-rank-btn"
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

        <div className="dn-rank-visual__toolbar">
          <div className="dn-rank-step-actions">
            <button
              type="button"
              className={`dn-rank-btn${showUnitCube ? ' dn-rank-btn--active' : ''}`}
              onClick={() => setShowUnitCube((prev) => !prev)}
            >
              Unit Cube
            </button>
            <button
              type="button"
              className={`dn-rank-btn${showSpanGeometry ? ' dn-rank-btn--active' : ''}`}
              onClick={() => setShowSpanGeometry((prev) => !prev)}
            >
              Column Span
            </button>
            <button
              type="button"
              className={`dn-rank-btn${showBasisVectors ? ' dn-rank-btn--active' : ''}`}
              onClick={() => setShowBasisVectors((prev) => !prev)}
            >
              Basis Vectors
            </button>
            <button
              type="button"
              className={`dn-rank-btn${showGrid ? ' dn-rank-btn--active' : ''}`}
              onClick={() => setShowGrid((prev) => !prev)}
            >
              Floor Grid
            </button>
          </div>
          <span className="dn-badge dn-badge--cyan">Interactive 3D Subspace</span>
        </div>

        <div className="dn-rank-visual__svg-wrap">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_3D_VIEWPORT.width} ${SVG_3D_VIEWPORT.height}`}
            className="dn-rank-visual__svg dn-rank-visual__svg--3d"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="img"
            aria-label={geom.title}
          >
            <defs>
              <marker
                id="rank3d-arrow-cyan"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="#22d3ee" />
              </marker>
              <marker
                id="rank3d-arrow-amber"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="#f59e0b" />
              </marker>
              <marker
                id="rank3d-arrow-green"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill="#22c55e" />
              </marker>
            </defs>

            {/* XY Floor Grid */}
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

            {/* Axes */}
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

            {/* Unit Cube Reference Wireframe */}
            {showUnitCube
              ? scene3D.unitEdges.map((edge) => (
                  <line
                    key={edge.id}
                    x1={edge.x1}
                    y1={edge.y1}
                    x2={edge.x2}
                    y2={edge.y2}
                    stroke="rgba(245, 245, 245, 0.2)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                ))
              : null}

            {/* Rank 3: Full 3D Parallelepiped */}
            {showSpanGeometry && geom.showVolume ? (
              <g>
                {scene3D.faces.map((face) =>
                  face.isDegenerate ? null : (
                    <polygon
                      key={face.id}
                      points={face.pointsAttr}
                      fill={`rgba(34, 211, 238, ${(0.08 + face.lightIntensity * 0.2).toFixed(3)})`}
                      stroke="rgba(34, 211, 238, 0.45)"
                      strokeWidth="1"
                      strokeLinejoin="round"
                    />
                  )
                )}
                {scene3D.transformedEdges.map((edge) => (
                  <line
                    key={edge.id}
                    x1={edge.x1}
                    y1={edge.y1}
                    x2={edge.x2}
                    y2={edge.y2}
                    stroke="#22d3ee"
                    strokeOpacity="0.72"
                    strokeWidth="1.35"
                  />
                ))}
              </g>
            ) : null}

            {/* Rank 2: True 2D Plane Subspace (no fake 3D volume fill) */}
            {showSpanGeometry && geom.showPlane && geom.planePatch ? (
              <g>
                <polygon
                  points={geom.planePatch.pointsAttr}
                  fill="rgba(34, 211, 238, 0.14)"
                  stroke="rgba(34, 211, 238, 0.65)"
                  strokeWidth="1.4"
                />
                {geom.planePatch.gridLines.map((line) => (
                  <line
                    key={line.id}
                    x1={line.p1.sx}
                    y1={line.p1.sy}
                    x2={line.p2.sx}
                    y2={line.p2.sy}
                    stroke={
                      line.center
                        ? 'rgba(34, 211, 238, 0.45)'
                        : 'rgba(34, 211, 238, 0.2)'
                    }
                    strokeWidth={line.center ? 1.2 : 0.9}
                  />
                ))}
              </g>
            ) : null}

            {/* Rank 1: 1D Line Subspace */}
            {showSpanGeometry && geom.showLine && geom.lineSpan ? (
              <line
                x1={geom.lineSpan.start.sx}
                y1={geom.lineSpan.start.sy}
                x2={geom.lineSpan.end.sx}
                y2={geom.lineSpan.end.sy}
                stroke="rgba(34, 211, 238, 0.85)"
                strokeWidth="2.6"
                strokeDasharray="6 4"
              />
            ) : null}

            {/* Basis Vectors */}
            {showBasisVectors
              ? scene3D.basisItems.map((item) =>
                  item.isZero ? null : (
                    <g key={item.id}>
                      <line
                        x1={scene3D.origin.sx}
                        y1={scene3D.origin.sy}
                        x2={item.tip.sx}
                        y2={item.tip.sy}
                        stroke={item.color}
                        strokeWidth={item.isPivotCol ? 2.8 : 2}
                        markerEnd={
                          item.id === 'e1'
                            ? 'url(#rank3d-arrow-cyan)'
                            : item.id === 'e2'
                              ? 'url(#rank3d-arrow-amber)'
                              : 'url(#rank3d-arrow-green)'
                        }
                      />
                    </g>
                  )
                )
              : null}

            {showBasisVectors
              ? scene3D.vertexLabels
                  .filter((lbl) => lbl.id !== 'v7' || geom.showVolume)
                  .map((lbl) => (
                    <text
                      key={lbl.id}
                      x={lbl.x}
                      y={lbl.y}
                      fill={
                        lbl.id === 'v1'
                          ? '#22d3ee'
                          : lbl.id === 'v2'
                            ? '#f59e0b'
                            : lbl.id === 'v3'
                              ? '#22c55e'
                              : '#f5f5f5'
                      }
                      fontSize="11.5"
                      fontWeight="600"
                    >
                      {lbl.label}
                    </text>
                  ))
              : null}

            {/* Origin Point */}
            <circle
              cx={scene3D.origin.sx}
              cy={scene3D.origin.sy}
              r={geom.showOriginCollapse ? 7.5 : 4.2}
              fill={geom.showOriginCollapse ? '#fb7185' : '#f5f5f5'}
              stroke="#080808"
              strokeWidth="1.6"
            />
          </svg>
        </div>

        <div className="dn-rank-visual__hint">
          <span>Drag to orbit camera • Scroll to zoom • {geom.title}</span>
          {scene3D.isNormalized ? (
            <span className="dn-badge dn-badge--warning">
              Display-Normalized Scale
            </span>
          ) : null}
        </div>
      </div>

      {/* Geometric Interpretation Column */}
      <aside className="dn-rank-panel">
        <div className="dn-rank-panel__header">
          <h3 className="dn-rank-panel__title">3D Rank Geometry</h3>
          <span className="dn-badge dn-badge--cyan">Rank {geom.rank} / 3</span>
        </div>

        <p className="dn-rank-panel__sub">{geom.subtitle}</p>

        <div className="dn-rank-meta-list">
          <div className="dn-rank-meta-row">
            <span>Image Dimension</span>
            <strong>{geom.rank}D Subspace of ℝ³</strong>
          </div>
          <div className="dn-rank-meta-row">
            <span>Null Space Dimension</span>
            <strong>{geom.nullity}D Subspace</strong>
          </div>
          {scene3D.basisItems.map((item) => (
            <div key={item.id} className="dn-rank-meta-row">
              <span>
                {item.label} ({item.isPivotCol ? 'Pivot' : 'Dependent'})
              </span>
              <strong>
                [{formatMathNumber(item.raw[0], 3)}, {formatMathNumber(item.raw[1], 3)},{' '}
                {formatMathNumber(item.raw[2], 3)}]
              </strong>
            </div>
          ))}
        </div>

        {scene3D.isNormalized ? (
          <div className="dn-rank-note dn-rank-note--uncertain">
            Extreme vector magnitudes were proportionally scaled for viewport visibility
            while preserving exact directions, plane alignment, and rank dimension.
          </div>
        ) : null}
      </aside>
    </div>
  )
}

export function MatrixRankVisual({ matrix, rankResult, onSwitchToMath }) {
  const { rows, cols } = rankResult
  const is2D = rows === 2 && cols === 2
  const is3D = rows === 3 && cols === 3

  if (!is2D && !is3D) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">
            {rows}×{cols} GEOMETRIC SCOPE
          </span>
          <h2>
            Direct ℝ² / ℝ³ Vector Visualization Applies to 2×2 and 3×3 Matrices
          </h2>
          <p>
            Your {rows}×{cols} matrix maps vectors from{' '}
            <code className="dn-mono">ℝ^{cols}</code> into{' '}
            <code className="dn-mono">ℝ^{rows}</code>, producing a{' '}
            <strong>{rankResult.rank}-dimensional</strong> column space with a{' '}
            <strong>{rankResult.nullity}-dimensional</strong> null space. Switch
            to Mathematical Mode to inspect full step-by-step REF/RREF derivations
            for any 1×1 through 6×6 matrix.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton
              variant="primary"
              size="sm"
              onClick={onSwitchToMath}
            >
              Inspect Steps in Mathematical Mode
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="dn-rank-visual">
      {is2D ? (
        <Rank2DScene matrix={matrix} rankResult={rankResult} />
      ) : (
        <Rank3DScene matrix={matrix} rankResult={rankResult} />
      )}
    </div>
  )
}

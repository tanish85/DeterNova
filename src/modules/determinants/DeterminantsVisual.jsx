import { useState } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { formatMathNumber } from '../../math/numberFormat.js'
import './DeterminantsVisual.css'

function formatMeasureText(detResult, absolute = false) {
  if (!detResult || detResult.numericalFailure) {
    return 'Undetermined'
  }
  if (
    detResult.determinantRangeStatus === 'underflow' ||
    detResult.determinantRangeStatus === 'overflow'
  ) {
    const signPrefix = absolute
      ? ''
      : (detResult.determinantSign ?? 1) < 0
        ? '−'
        : '+'
    if (typeof detResult.log10Abs === 'number' && Number.isFinite(detResult.log10Abs)) {
      return `≈ ${signPrefix}10^(${formatMathNumber(detResult.log10Abs, 5)})`
    }
    return `Out of Range (${detResult.determinantRangeStatus})`
  }
  const val = absolute ? Math.abs(detResult.value) : detResult.value
  return formatMathNumber(val)
}

function getOrientationMeta(detResult) {
  if (detResult.numericalFailure || detResult.isNearSingular) {
    return {
      tone: 'warning',
      title: detResult.numericalFailure
        ? 'Undetermined (Numerical Overflow)'
        : 'Uncertain (Near-Singular Conditioning)',
      detail:
        'Finite-precision conditioning is unreliable; orientation cannot be confirmed confidently.',
    }
  }
  if (detResult.isSingular) {
    return {
      tone: 'negative',
      title: 'Collapsed (Zero Area / Volume)',
      detail:
        'Linearly dependent columns flatten the unit square/cube into a lower-dimensional subspace.',
    }
  }
  if ((detResult.determinantSign ?? 0) < 0) {
    return {
      tone: 'violet',
      title: 'Reversed (−)',
      detail:
        'Negative determinant flips orientation (reflection / left-handed mapping) while scaling geometry by |det(A)|.',
    }
  }
  return {
    tone: 'cyan',
    title: 'Preserved (+)',
    detail:
      'Positive determinant preserves orientation (counter-clockwise in 2D / right-handed in 3D).',
  }
}

function getNormalizedVectors(vectors) {
  let maxAbs = 0
  for (const vec of vectors) {
    for (const coord of vec) {
      const a = Math.abs(coord)
      if (a > maxAbs) maxAbs = a
    }
  }

  const extremeScale =
    !Number.isFinite(maxAbs) ||
    maxAbs > 1e5 ||
    (maxAbs > 0 && maxAbs < 1e-3)

  if (!extremeScale || maxAbs === 0 || !Number.isFinite(maxAbs)) {
    return { vectors, isNormalized: false, maxAbs }
  }

  const scale = 2 / maxAbs
  return {
    vectors: vectors.map((vec) => vec.map((c) => c * scale)),
    isNormalized: true,
    maxAbs,
  }
}

function Visual2DScene({ matrix, detResult }) {
  const rawV1 = [matrix[0][0], matrix[1][0]]
  const rawV2 = [matrix[0][1], matrix[1][1]]

  const { vectors, isNormalized } = getNormalizedVectors([rawV1, rawV2])
  const [v1, v2] = vectors
  const sum = [v1[0] + v2[0], v1[1] + v2[1]]

  const allX = [0, 1, v1[0], v2[0], sum[0]]
  const allY = [0, 1, v1[1], v2[1], sum[1]]
  const maxExtent = Math.max(
    2.2,
    ...allX.map((x) => Math.abs(x)),
    ...allY.map((y) => Math.abs(y))
  )
  const bound = maxExtent * 1.25

  const width = 460
  const height = 340
  const cx = width / 2
  const cy = height / 2
  const pxPerUnit = Math.min(width, height) / (2 * bound)

  const toSvg = ([x, y]) => [cx + x * pxPerUnit, cy - y * pxPerUnit]

  const originSvg = toSvg([0, 0])
  const u1Svg = toSvg([1, 0])
  const u2Svg = toSvg([0, 1])
  const u12Svg = toSvg([1, 1])

  const p1Svg = toSvg(v1)
  const p2Svg = toSvg(v2)
  const pSumSvg = toSvg(sum)

  const tickStep = bound > 10 ? Math.ceil(bound / 4) : bound > 4 ? 2 : 1
  const ticks = []
  for (let t = -Math.floor(bound / tickStep) * tickStep; t <= bound; t += tickStep) {
    if (t !== 0) ticks.push(t)
  }

  const isNegative = (detResult.determinantSign ?? 0) < 0 && !detResult.isSingular
  const isCollapsed = detResult.isSingular === true

  const polyFill = isCollapsed
    ? 'rgba(251, 113, 133, 0.14)'
    : isNegative
      ? 'rgba(168, 85, 247, 0.22)'
      : 'rgba(34, 211, 238, 0.2)'
  const polyStroke = isCollapsed
    ? '#fb7185'
    : isNegative
      ? '#c084fc'
      : '#22d3ee'

  return (
    <div className="dn-det-visual__stage">
      <div className="dn-det-visual__stage-bar">
        <span className="dn-det-visual__stage-title">
          2D Planar Transformation · T(ê₁, ê₂)
        </span>
        {isNormalized && (
          <span className="dn-det-pill dn-det-pill--warning">
            Normalized Direction Preview
          </span>
        )}
      </div>

      <div className="dn-det-visual__svg-wrap">
        <svg
          className="dn-det-visual__svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="2D determinant visualization comparing unit square to transformed parallelogram"
        >
          <defs>
            <marker
              id="det-2d-arrow-cyan"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M1 1.5L9 5L1 8.5L3 5L1 1.5Z" fill="#67e8f9" />
            </marker>
            <marker
              id="det-2d-arrow-violet"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M1 1.5L9 5L1 8.5L3 5L1 1.5Z" fill="#c084fc" />
            </marker>
          </defs>

          {/* Grid */}
          <g stroke="#64748b" strokeOpacity="0.18" strokeWidth="1">
            {ticks.map((t) => {
              const [gx] = toSvg([t, 0])
              const [, gy] = toSvg([0, t])
              return (
                <g key={t}>
                  <line x1={gx} y1={12} x2={gx} y2={height - 12} />
                  <line x1={12} y1={gy} x2={width - 12} y2={gy} />
                </g>
              )
            })}
          </g>

          {/* Axes */}
          <g stroke="#94a3b8" strokeOpacity="0.42" strokeWidth="1.2">
            <line x1={12} y1={cy} x2={width - 12} y2={cy} />
            <line x1={cx} y1={12} x2={cx} y2={height - 12} />
          </g>

          {/* Unit Square Reference */}
          <polygon
            points={`${originSvg[0]},${originSvg[1]} ${u1Svg[0]},${u1Svg[1]} ${u12Svg[0]},${u12Svg[1]} ${u2Svg[0]},${u2Svg[1]}`}
            fill="rgba(148, 163, 184, 0.07)"
            stroke="#94a3b8"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
            strokeWidth="1.25"
          />

          {/* Transformed Parallelogram */}
          <polygon
            points={`${originSvg[0]},${originSvg[1]} ${p1Svg[0]},${p1Svg[1]} ${pSumSvg[0]},${pSumSvg[1]} ${p2Svg[0]},${p2Svg[1]}`}
            fill={polyFill}
            stroke={polyStroke}
            strokeWidth={isCollapsed ? 2 : 1.75}
            strokeDasharray={isCollapsed ? '5 3' : undefined}
          />

          {/* Column Vectors */}
          {(v1[0] !== 0 || v1[1] !== 0) && (
            <line
              x1={originSvg[0]}
              y1={originSvg[1]}
              x2={p1Svg[0]}
              y2={p1Svg[1]}
              stroke="#67e8f9"
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd="url(#det-2d-arrow-cyan)"
            />
          )}

          {(v2[0] !== 0 || v2[1] !== 0) && (
            <line
              x1={originSvg[0]}
              y1={originSvg[1]}
              x2={p2Svg[0]}
              y2={p2Svg[1]}
              stroke="#c084fc"
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd="url(#det-2d-arrow-violet)"
            />
          )}

          <circle cx={originSvg[0]} cy={originSvg[1]} r="4" fill="#eef4ff" stroke="#22d3ee" strokeWidth="1.5" />

          {/* Labels */}
          <g fontFamily="JetBrains Mono, monospace" fontSize="11">
            {(v1[0] !== 0 || v1[1] !== 0) && (
              <text x={p1Svg[0] + 6} y={p1Svg[1] - 6} fill="#67e8f9">
                Aê₁
              </text>
            )}
            {(v2[0] !== 0 || v2[1] !== 0) && (
              <text
                x={p2Svg[0] + 6}
                y={
                  Math.hypot(p2Svg[0] - p1Svg[0], p2Svg[1] - p1Svg[1]) < 24
                    ? p2Svg[1] + 14
                    : p2Svg[1] - 6
                }
                fill="#d8b4fe"
              >
                Aê₂
              </text>
            )}
            <text x={width - 24} y={cy - 6} fill="#94a3b8">
              x
            </text>
            <text x={cx + 8} y={24} fill="#94a3b8">
              y
            </text>
          </g>
        </svg>
      </div>

      <div className="dn-det-visual__legend">
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: '#94a3b8', opacity: 0.6 }}
          />
          Unit Square (Area = 1)
        </span>
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: '#67e8f9' }}
          />
          Column 1 (Aê₁)
        </span>
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: '#c084fc' }}
          />
          Column 2 (Aê₂)
        </span>
      </div>
    </div>
  )
}

function Visual3DScene({ matrix, detResult }) {
  const [yawDeg, setYawDeg] = useState(36)

  const rawV1 = [matrix[0][0], matrix[1][0], matrix[2][0]]
  const rawV2 = [matrix[0][1], matrix[1][1], matrix[2][1]]
  const rawV3 = [matrix[0][2], matrix[1][2], matrix[2][2]]

  const { vectors, isNormalized } = getNormalizedVectors([rawV1, rawV2, rawV3])
  const [v1, v2, v3] = vectors

  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

  // 8 vertices of the parallelepiped spanned by (v1, v2, v3)
  const verts = [
    [0, 0, 0], // 0: 0
    v1, // 1: v1
    v2, // 2: v2
    v3, // 3: v3
    add3(v1, v2), // 4: v1+v2
    add3(v1, v3), // 5: v1+v3
    add3(v2, v3), // 6: v2+v3
    add3(add3(v1, v2), v3), // 7: v1+v2+v3
  ]

  const unitVerts = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 1, 0],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ]

  const yaw = (yawDeg * Math.PI) / 180
  const pitch = 0.44
  const cosY = Math.cos(yaw)
  const sinY = Math.sin(yaw)
  const cosP = Math.cos(pitch)
  const sinP = Math.sin(pitch)

  const projectPoint = ([x, y, z]) => {
    // Rotate in XY plane by yaw, then tilt Z upward by pitch
    const rx = x * cosY - y * sinY
    const ry = x * sinY + y * cosY
    const screenX = rx
    const screenY = z * cosP - ry * sinP
    const depth = ry * cosP + z * sinP
    return { x: screenX, y: screenY, depth }
  }

  const allProjected = [...verts, ...unitVerts].map(projectPoint)
  const maxSpan = Math.max(
    2.2,
    ...allProjected.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y)))
  )

  const width = 460
  const height = 350
  const cx = width / 2
  const cy = height / 2 + 12
  const scale = Math.min(width, height) / (2.55 * maxSpan)

  const toSvg = (pt3) => {
    const p = projectPoint(pt3)
    return {
      sx: cx + p.x * scale,
      sy: cy - p.y * scale,
      depth: p.depth,
    }
  }

  const pVerts = verts.map(toSvg)
  const pUnit = unitVerts.map(toSvg)
  const axisX = toSvg([maxSpan * 0.9, 0, 0])
  const axisY = toSvg([0, maxSpan * 0.9, 0])
  const axisZ = toSvg([0, 0, maxSpan * 0.9])
  const origin = pVerts[0]

  const faces = [
    [0, 1, 4, 2],
    [3, 5, 7, 6],
    [0, 1, 5, 3],
    [2, 4, 7, 6],
    [0, 2, 6, 3],
    [1, 4, 7, 5],
  ].map((indices) => {
    const avgDepth =
      indices.reduce((sum, idx) => sum + pVerts[idx].depth, 0) / 4
    return { indices, avgDepth }
  })
  faces.sort((a, b) => b.avgDepth - a.avgDepth)

  const edges = [
    [0, 1],
    [0, 2],
    [0, 3],
    [1, 4],
    [1, 5],
    [2, 4],
    [2, 6],
    [3, 5],
    [3, 6],
    [4, 7],
    [5, 7],
    [6, 7],
  ]

  const isNegative = (detResult.determinantSign ?? 0) < 0 && !detResult.isSingular
  const isCollapsed = detResult.isSingular === true

  const faceFill = isCollapsed
    ? 'rgba(251, 113, 133, 0.12)'
    : isNegative
      ? 'rgba(168, 85, 247, 0.16)'
      : 'rgba(34, 211, 238, 0.15)'
  const edgeStroke = isCollapsed
    ? '#fb7185'
    : isNegative
      ? '#c084fc'
      : '#22d3ee'

  return (
    <div className="dn-det-visual__stage">
      <div className="dn-det-visual__stage-bar">
        <span className="dn-det-visual__stage-title">
          3D Parallelepiped · T(ê₁, ê₂, ê₃)
        </span>

        <label className="dn-det-visual__orbit-control">
          <span>Rotate View</span>
          <input
            type="range"
            min="-180"
            max="180"
            value={yawDeg}
            onChange={(e) => setYawDeg(Number(e.target.value))}
            aria-label="Rotate 3D projection yaw"
          />
        </label>
      </div>

      {isNormalized && (
        <span className="dn-det-pill dn-det-pill--warning">
          Normalized Direction Preview
        </span>
      )}

      <div className="dn-det-visual__svg-wrap">
        <svg
          className="dn-det-visual__svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="3D determinant visualization comparing unit cube to transformed parallelepiped"
        >
          {/* Reference 3D Axes */}
          <g stroke="#64748b" strokeOpacity="0.32" strokeWidth="1.1">
            <line x1={origin.sx} y1={origin.sy} x2={axisX.sx} y2={axisX.sy} />
            <line x1={origin.sx} y1={origin.sy} x2={axisY.sx} y2={axisY.sy} />
            <line x1={origin.sx} y1={origin.sy} x2={axisZ.sx} y2={axisZ.sy} />
          </g>

          {/* Reference Unit Cube */}
          <g
            stroke="#94a3b8"
            strokeOpacity="0.34"
            strokeWidth="1.1"
            strokeDasharray="3.5 3.5"
          >
            {edges.map(([i, j], idx) => (
              <line
                key={`unit-${idx}`}
                x1={pUnit[i].sx}
                y1={pUnit[i].sy}
                x2={pUnit[j].sx}
                y2={pUnit[j].sy}
              />
            ))}
          </g>

          {/* Transformed Parallelepiped Faces */}
          {faces.map((face, idx) => (
            <polygon
              key={`face-${idx}`}
              points={face.indices
                .map((i) => `${pVerts[i].sx},${pVerts[i].sy}`)
                .join(' ')}
              fill={faceFill}
              stroke={edgeStroke}
              strokeOpacity="0.35"
              strokeWidth="1"
            />
          ))}

          {/* Parallelepiped Edges */}
          <g
            stroke={edgeStroke}
            strokeOpacity="0.85"
            strokeWidth={isCollapsed ? 1.8 : 1.4}
            strokeDasharray={isCollapsed ? '4 3' : undefined}
          >
            {edges.map(([i, j], idx) => (
              <line
                key={`edge-${idx}`}
                x1={pVerts[i].sx}
                y1={pVerts[i].sy}
                x2={pVerts[j].sx}
                y2={pVerts[j].sy}
              />
            ))}
          </g>

          {/* Basis Column Vectors */}
          <line
            x1={origin.sx}
            y1={origin.sy}
            x2={pVerts[1].sx}
            y2={pVerts[1].sy}
            stroke="#67e8f9"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line
            x1={origin.sx}
            y1={origin.sy}
            x2={pVerts[2].sx}
            y2={pVerts[2].sy}
            stroke="#c084fc"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <line
            x1={origin.sx}
            y1={origin.sy}
            x2={pVerts[3].sx}
            y2={pVerts[3].sy}
            stroke="#34d399"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          <circle cx={origin.sx} cy={origin.sy} r="4" fill="#eef4ff" stroke="#22d3ee" strokeWidth="1.5" />

          <g fontFamily="JetBrains Mono, monospace" fontSize="11">
            {(v1[0] !== 0 || v1[1] !== 0 || v1[2] !== 0) && (
              <text x={pVerts[1].sx + 6} y={pVerts[1].sy - 4} fill="#67e8f9">
                Aê₁
              </text>
            )}
            {(v2[0] !== 0 || v2[1] !== 0 || v2[2] !== 0) && (
              <text
                x={pVerts[2].sx + 6}
                y={
                  Math.hypot(
                    pVerts[2].sx - pVerts[1].sx,
                    pVerts[2].sy - pVerts[1].sy
                  ) < 22
                    ? pVerts[2].sy + 14
                    : pVerts[2].sy - 4
                }
                fill="#d8b4fe"
              >
                Aê₂
              </text>
            )}
            {(v3[0] !== 0 || v3[1] !== 0 || v3[2] !== 0) && (
              <text
                x={pVerts[3].sx + 6}
                y={
                  Math.hypot(
                    pVerts[3].sx - pVerts[1].sx,
                    pVerts[3].sy - pVerts[1].sy
                  ) < 22 ||
                  Math.hypot(
                    pVerts[3].sx - pVerts[2].sx,
                    pVerts[3].sy - pVerts[2].sy
                  ) < 22
                    ? pVerts[3].sy + 14
                    : pVerts[3].sy - 4
                }
                fill="#6ee7b7"
              >
                Aê₃
              </text>
            )}
          </g>
        </svg>
      </div>

      <div className="dn-det-visual__legend">
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: '#94a3b8', opacity: 0.6 }}
          />
          Unit Cube (Volume = 1)
        </span>
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: '#67e8f9' }}
          />
          Aê₁
        </span>
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: '#c084fc' }}
          />
          Aê₂
        </span>
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: '#34d399' }}
          />
          Aê₃
        </span>
      </div>
    </div>
  )
}

export function DeterminantsVisual({
  matrix,
  dimensions,
  capabilities,
  detResult,
  onSwitchToMath,
  onOpenSizeSelect,
}) {
  if (!capabilities.canVisualize) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--violet">
            VISUALIZATION SCOPE NOTICE
          </span>
          <h2>
            Geometric Determinant View Supports 2×2 and 3×3
          </h2>
          <p>
            Interactive signed-area and signed-volume visualization is built for{' '}
            <code className="dn-mono">2×2</code> (ℝ²) and{' '}
            <code className="dn-mono">3×3</code> (ℝ³) transformations. Your{' '}
            {dimensions.rows}×{dimensions.cols} matrix evaluates in full inside
            Mathematical Mode.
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
    )
  }

  const orientation = getOrientationMeta(detResult)
  const hasReliabilityWarning =
    detResult.numericalFailure ||
    detResult.isNearSingular ||
    detResult.determinantRangeStatus !== 'in-range'

  const columnVectors = Array.from({ length: dimensions.cols }, (_, c) =>
    matrix.map((row) => formatMathNumber(row[c], 6))
  )

  return (
    <div className="dn-det-visual">
      {hasReliabilityWarning && (
        <div
          className={[
            'dn-det-note',
            detResult.numericalFailure
              ? 'dn-det-note--negative'
              : 'dn-det-note--warning',
          ].join(' ')}
          role="alert"
        >
          <strong>Numerical Notice:</strong> {detResult.singularityNote}
        </div>
      )}

      <div className="dn-det-visual__layout">
        {capabilities.is2DVisual ? (
          <Visual2DScene matrix={matrix} detResult={detResult} />
        ) : (
          <Visual3DScene matrix={matrix} detResult={detResult} />
        )}

        <aside
          className="dn-det-visual__metrics"
          aria-label="Geometric determinant metrics"
        >
          <div className="dn-det-visual__card">
            <span className="dn-det-visual__card-label">
              Signed Determinant · det(A)
            </span>
            <span
              className={[
                'dn-det-visual__card-value',
                orientation.tone === 'violet'
                  ? 'dn-det-visual__card-value--violet'
                  : orientation.tone === 'warning'
                    ? 'dn-det-visual__card-value--warning'
                    : orientation.tone === 'negative'
                      ? 'dn-det-visual__card-value--negative'
                      : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {formatMeasureText(detResult, false)}
            </span>
            <span className="dn-det-visual__card-sub">
              Includes orientation sign (+ / −).
            </span>
          </div>

          <div className="dn-det-visual__card">
            <span className="dn-det-visual__card-label">
              {capabilities.is2DVisual
                ? 'Geometric Area · |det(A)|'
                : 'Geometric Volume · |det(A)|'}
            </span>
            <span className="dn-det-visual__card-value">
              {formatMeasureText(detResult, true)}
            </span>
            <span className="dn-det-visual__card-sub">
              Unsigned scaling factor relative to the unit{' '}
              {capabilities.is2DVisual ? 'square' : 'cube'} (1).
            </span>
          </div>

          <div className="dn-det-visual__card">
            <span className="dn-det-visual__card-label">Orientation</span>
            <span
              className={[
                'dn-det-visual__card-value',
                orientation.tone === 'violet'
                  ? 'dn-det-visual__card-value--violet'
                  : orientation.tone === 'warning'
                    ? 'dn-det-visual__card-value--warning'
                    : orientation.tone === 'negative'
                      ? 'dn-det-visual__card-value--negative'
                      : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ fontSize: '1.05rem' }}
            >
              {orientation.title}
            </span>
            <span className="dn-det-visual__card-sub">{orientation.detail}</span>
          </div>

          <div className="dn-det-visual__card">
            <span className="dn-det-visual__card-label">
              Transformed Basis Columns
            </span>
            <div className="dn-det-visual__vectors">
              {columnVectors.map((vec, idx) => (
                <div key={idx} className="dn-det-visual__vector-row">
                  <span>Aê{idx + 1}</span>
                  <span>[{vec.join(', ')}]ᵀ</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

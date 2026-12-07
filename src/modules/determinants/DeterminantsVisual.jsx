import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { formatMathNumber } from '../../math/numberFormat.js'
import { DeterminantsVisual3D } from './DeterminantsVisual3D.jsx'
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
    if (
      typeof detResult.log10Abs === 'number' &&
      Number.isFinite(detResult.log10Abs)
    ) {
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
      title: 'Space Collapsed (det = 0)',
      detail:
        'Linearly dependent columns collapse the unit square/cube into a lower-dimensional plane, line, or point.',
    }
  }
  if ((detResult.determinantSign ?? 0) < 0) {
    return {
      tone: 'violet',
      title: 'Reversed (−)',
      detail:
        'Negative determinant reverses orientation (reflection / left-handed mapping) while scaling measure by |det(A)|.',
    }
  }
  return {
    tone: 'cyan',
    title: 'Preserved (+)',
    detail:
      'Positive determinant preserves orientation (counter-clockwise in 2D / right-handed in 3D).',
  }
}

function getTransformationInterpretation(detResult, is2D) {
  const measureNoun = is2D ? 'Area' : 'Volume'

  if (detResult.numericalFailure || detResult.isNearSingular) {
    return {
      label: 'Undetermined Scaling',
      detail:
        'Numerical uncertainty prevents reliable geometric scaling classification.',
    }
  }

  if (detResult.isSingular) {
    return {
      label: `${measureNoun} Collapses`,
      detail: is2D
        ? '2D area collapses to 0 (collinear or zero columns).'
        : '3D volume collapses to 0 (coplanar, collinear, or zero columns).',
    }
  }

  if (detResult.determinantRangeStatus === 'overflow') {
    return {
      label:
        detResult.determinantSign < 0
          ? 'Extreme Expansion + Orientation Flip'
          : 'Extreme Expansion',
      detail: `${measureNoun} expands beyond IEEE-754 scalar range (≈ 10^${formatMathNumber(detResult.log10Abs, 4)}×).`,
    }
  }

  if (detResult.determinantRangeStatus === 'underflow') {
    return {
      label:
        detResult.determinantSign < 0
          ? 'Extreme Contraction + Orientation Flip'
          : 'Extreme Contraction',
      detail: `${measureNoun} contracts below IEEE-754 scalar range (≈ 10^${formatMathNumber(detResult.log10Abs, 4)}×) without collapsing to 0.`,
    }
  }

  const absDet = Math.abs(detResult.value)
  const isReversed = detResult.value < 0
  const flipSuffix = isReversed ? ' and reverses orientation' : ''

  if (Math.abs(absDet - 1) <= 1e-12) {
    return {
      label: isReversed
        ? `${measureNoun} Preserved + Reversed`
        : `${measureNoun} Preserved`,
      detail: isReversed
        ? `${measureNoun} stays 1× (isometric/equiareal) and reverses orientation.`
        : `${measureNoun} stays unchanged at 1×.`,
    }
  }

  if (absDet > 1) {
    return {
      label: isReversed
        ? `${measureNoun} Expansion + Flip`
        : `${measureNoun} Expansion`,
      detail: `${measureNoun} expands ${formatMathNumber(absDet, 6)} times${flipSuffix}.`,
    }
  }

  return {
    label: isReversed
      ? `${measureNoun} Contraction + Flip`
      : `${measureNoun} Contraction`,
    detail: `${measureNoun} contracts to ${formatMathNumber(absDet, 6)}×${flipSuffix}.`,
  }
}

function getNormalized2DVectors(vectors) {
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
    return { vectors, isNormalized: false }
  }

  const scale = 2 / maxAbs
  return {
    vectors: vectors.map((vec) => vec.map((c) => c * scale)),
    isNormalized: true,
  }
}

function Visual2DScene({ matrix, detResult }) {
  const rawV1 = [matrix[0][0], matrix[1][0]]
  const rawV2 = [matrix[0][1], matrix[1][1]]

  const { vectors, isNormalized } = getNormalized2DVectors([rawV1, rawV2])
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

          <g stroke="#94a3b8" strokeOpacity="0.42" strokeWidth="1.2">
            <line x1={12} y1={cy} x2={width - 12} y2={cy} />
            <line x1={cx} y1={12} x2={cx} y2={height - 12} />
          </g>

          <polygon
            points={`${originSvg[0]},${originSvg[1]} ${u1Svg[0]},${u1Svg[1]} ${u12Svg[0]},${u12Svg[1]} ${u2Svg[0]},${u2Svg[1]}`}
            fill="rgba(148, 163, 184, 0.07)"
            stroke="#94a3b8"
            strokeOpacity="0.45"
            strokeDasharray="4 4"
            strokeWidth="1.25"
          />

          <polygon
            points={`${originSvg[0]},${originSvg[1]} ${p1Svg[0]},${p1Svg[1]} ${pSumSvg[0]},${pSumSvg[1]} ${p2Svg[0]},${p2Svg[1]}`}
            fill={polyFill}
            stroke={polyStroke}
            strokeWidth={isCollapsed ? 2 : 1.75}
            strokeDasharray={isCollapsed ? '5 3' : undefined}
          />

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

          <circle
            cx={originSvg[0]}
            cy={originSvg[1]}
            r="4"
            fill="#eef4ff"
            stroke="#22d3ee"
            strokeWidth="1.5"
          />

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
          <h2>Geometric Determinant View Supports 2×2 and 3×3</h2>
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
  const transformation = getTransformationInterpretation(
    detResult,
    capabilities.is2DVisual
  )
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
          <DeterminantsVisual3D matrix={matrix} detResult={detResult} />
        )}

        <aside
          className="dn-det-visual__metrics"
          aria-label="Geometric determinant telemetry"
        >
          <div className="dn-det-visual__card">
            <span className="dn-det-visual__card-label">
              Determinant · det(A)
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
              Signed scaling factor from the determinant engine.
            </span>
          </div>

          <div className="dn-det-visual__card">
            <span className="dn-det-visual__card-label">
              {capabilities.is2DVisual ? 'Area Scaling' : 'Volume Scaling'}
            </span>
            <span className="dn-det-visual__card-value">
              {formatMeasureText(detResult, true)}
            </span>
            <div className="dn-det-visual__volume-pair">
              <span>Original: 1</span>
              <span>Transformed: |det(A)|</span>
            </div>
            <span className="dn-det-visual__card-sub">
              |det(A)| gives the {capabilities.is2DVisual ? 'area' : 'volume'}{' '}
              scaling factor relative to the unit{' '}
              {capabilities.is2DVisual ? 'square' : 'cube'}.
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
              style={{ fontSize: '1.02rem' }}
            >
              {orientation.title}
            </span>
            <span className="dn-det-visual__card-sub">{orientation.detail}</span>
          </div>

          <div className="dn-det-visual__card">
            <span className="dn-det-visual__card-label">
              Transformation Type
            </span>
            <span
              className="dn-det-visual__card-value"
              style={{ fontSize: '0.98rem' }}
            >
              {transformation.label}
            </span>
            <span className="dn-det-visual__card-sub">
              {transformation.detail}
            </span>
          </div>

          <div className="dn-det-visual__card">
            <span className="dn-det-visual__card-label">
              Transformed Basis Vectors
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

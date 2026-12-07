import {
  computeNiceTickStep,
  formatTickLabel,
  normalizeVectorsForDisplay,
  projectScene3D,
} from './geometry3D.js'

function hypot2(v) {
  return Math.hypot(v[0], v[1])
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function length3(v) {
  return Math.hypot(v[0], v[1], v[2])
}

function scale3(v, s) {
  return [v[0] * s, v[1] * s, v[2] * s]
}

function add3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function pickIndependentBasis2D(displayCols, independentCols) {
  if (Array.isArray(independentCols) && independentCols.length > 0) {
    const idx = independentCols[0]
    if (displayCols[idx] && hypot2(displayCols[idx]) > 0) {
      return displayCols[idx]
    }
  }
  return hypot2(displayCols[0]) >= hypot2(displayCols[1])
    ? displayCols[0]
    : displayCols[1]
}

function pickTwoIndependentBasis3D(vectors, independentCols) {
  const ordered = []
  if (Array.isArray(independentCols)) {
    for (const idx of independentCols) {
      if (vectors[idx] && length3(vectors[idx]) > 0) {
        ordered.push(vectors[idx])
      }
    }
  }
  if (ordered.length < 2) {
    for (const v of vectors) {
      if (length3(v) > 0 && !ordered.includes(v)) {
        ordered.push(v)
      }
      if (ordered.length >= 2) break
    }
  }
  if (ordered.length < 2) {
    return null
  }

  const vA = ordered[0]
  const lenA = length3(vA)
  if (lenA === 0) return null
  const u1 = scale3(vA, 1 / lenA)

  let bestOrth = null
  let bestOrthLen = 0
  for (let i = 1; i < ordered.length; i += 1) {
    const candidate = ordered[i]
    const proj = dot3(candidate, u1)
    const orth = sub3(candidate, scale3(u1, proj))
    const orthLen = length3(orth)
    if (orthLen > bestOrthLen) {
      bestOrthLen = orthLen
      bestOrth = orth
    }
  }

  if (!bestOrth || bestOrthLen <= 1e-12) {
    // Fallback: check remaining vectors in full set
    for (const candidate of vectors) {
      const proj = dot3(candidate, u1)
      const orth = sub3(candidate, scale3(u1, proj))
      const orthLen = length3(orth)
      if (orthLen > bestOrthLen) {
        bestOrthLen = orthLen
        bestOrth = orth
      }
    }
  }

  if (!bestOrth || bestOrthLen <= 1e-12) {
    return null
  }

  const u2 = scale3(bestOrth, 1 / bestOrthLen)
  return { u1, u2 }
}

/**
 * Computes pure 2D geometric representation of Rank(A) for 2×2 matrices:
 * - Rank 2: full 2D column-space parallelogram
 * - Rank 1: 1D line subspace through the origin (no fake polygon fill)
 * - Rank 0: collapse to the origin point
 */
export function buildRank2DGeometry(
  matrix,
  rankResult,
  viewport = { width: 460, height: 360 }
) {
  const rank = Math.max(0, Math.min(2, rankResult.rank ?? 0))
  const rawCols = [
    [matrix[0][0], matrix[1][0]],
    [matrix[0][1], matrix[1][1]],
  ]
  const normInfo = normalizeVectorsForDisplay(rawCols)
  const displayCols = rawCols.map(([x, y]) => [
    x * normInfo.scaleFactor,
    y * normInfo.scaleFactor,
  ])
  const dv1 = displayCols[0]
  const dv2 = displayCols[1]
  const sum = [dv1[0] + dv2[0], dv1[1] + dv2[1]]

  const maxCoord = Math.max(
    2.2,
    Math.abs(dv1[0]),
    Math.abs(dv1[1]),
    Math.abs(dv2[0]),
    Math.abs(dv2[1]),
    Math.abs(sum[0]),
    Math.abs(sum[1])
  )

  const tickStep = computeNiceTickStep(maxCoord * 1.15)
  const bound = Math.max(
    tickStep * 2,
    Math.ceil((maxCoord * 1.15) / tickStep) * tickStep
  )

  const width = viewport.width
  const height = viewport.height
  const pad = 34
  const plotSpan = Math.min(width, height) - pad * 2
  const scale = plotSpan / (bound * 2)
  const originX = width * 0.5
  const originY = height * 0.5

  const toSvg = ([x, y]) => ({
    sx: originX + x * scale,
    sy: originY - y * scale,
  })

  const gridLines = []
  const steps = Math.round(bound / tickStep)
  for (let i = -steps; i <= steps; i += 1) {
    const val = i * tickStep
    const isAxis = i === 0
    const vStart = toSvg([val, -bound])
    const vEnd = toSvg([val, bound])
    const hStart = toSvg([-bound, val])
    const hEnd = toSvg([val === 0 ? bound : bound, val])
    gridLines.push({
      id: `v-${i}`,
      x1: vStart.sx,
      y1: vStart.sy,
      x2: vEnd.sx,
      y2: vEnd.sy,
      isAxis,
    })
    gridLines.push({
      id: `h-${i}`,
      x1: hStart.sx,
      y1: hStart.sy,
      x2: hEnd.sx,
      y2: hEnd.sy,
      isAxis,
    })
  }

  const ticks = []
  for (let i = -steps; i <= steps; i += 1) {
    if (i === 0) continue
    const val = i * tickStep
    const tx = toSvg([val, 0])
    const ty = toSvg([0, val])
    ticks.push({
      id: `tx-${i}`,
      x: tx.sx,
      y: tx.sy + 14,
      label: formatTickLabel(val),
    })
    ticks.push({
      id: `ty-${i}`,
      x: ty.sx - 10,
      y: ty.sy + 4,
      label: formatTickLabel(val),
      anchor: 'end',
    })
  }

  const originSvg = toSvg([0, 0])
  const unitSquare = [
    toSvg([0, 0]),
    toSvg([1, 0]),
    toSvg([1, 1]),
    toSvg([0, 1]),
  ]

  const pV1 = toSvg(dv1)
  const pV2 = toSvg(dv2)
  const pSum = toSvg(sum)

  let spanMode = 'origin'
  let lineSpan = null
  if (rank === 2) {
    spanMode = 'plane'
  } else if (rank === 1) {
    spanMode = 'line'
    const lead = pickIndependentBasis2D(
      displayCols,
      rankResult.independentOriginalColumns
    )
    const leadLen = hypot2(lead)
    if (leadLen > 0) {
      const ux = lead[0] / leadLen
      const uy = lead[1] / leadLen
      const rayLen = bound * 1.15
      lineSpan = {
        start: toSvg([-ux * rayLen, -uy * rayLen]),
        end: toSvg([ux * rayLen, uy * rayLen]),
        unitDir: [ux, uy],
      }
    }
  }

  const basisItems = [
    {
      id: 'e1',
      label: 'Aê₁',
      color: '#22d3ee',
      raw: rawCols[0],
      display: dv1,
      tip: pV1,
      isZero: dv1[0] === 0 && dv1[1] === 0,
      isPivotCol: rankResult.pivotColumns.includes(0),
    },
    {
      id: 'e2',
      label: 'Aê₂',
      color: '#f59e0b',
      raw: rawCols[1],
      display: dv2,
      tip: pV2,
      isZero: dv2[0] === 0 && dv2[1] === 0,
      isPivotCol: rankResult.pivotColumns.includes(1),
    },
  ]

  return {
    dimension: 2,
    rank,
    nullity: rankResult.nullity,
    spanMode,
    showPolygonFill: rank === 2,
    showLineSpan: rank === 1 && lineSpan !== null,
    showOriginCollapse: rank === 0,
    isNormalized: normInfo.isNormalized,
    bound,
    tickStep,
    origin: originSvg,
    gridLines,
    ticks,
    unitSquare,
    parallelogram: [originSvg, pV1, pSum, pV2],
    lineSpan,
    basisItems,
    title:
      rank === 2
        ? 'Rank 2 — Full 2D Plane Span (ℝ²)'
        : rank === 1
          ? 'Rank 1 — Collapsed to 1D Line Span'
          : 'Rank 0 — Collapsed to Origin {0}',
    subtitle:
      rank === 2
        ? 'Columns span all of ℝ² with nonzero area and trivial null space.'
        : rank === 1
          ? 'Both columns are collinear; output collapses onto a 1D line through the origin (nullity = 1).'
          : 'Zero transformation sends every vector in ℝ² directly to the origin (nullity = 2).',
  }
}

/**
 * Computes pure 3D geometric representation of Rank(A) for 3×3 matrices,
 * reusing `projectScene3D` from `geometry3D.js`:
 * - Rank 3: full 3D parallelepiped volume
 * - Rank 2: 2D plane subspace through the origin (wireframe patch, no fake 3D volume)
 * - Rank 1: 1D line subspace through the origin
 * - Rank 0: collapse to the origin point
 */
export function buildRank3DGeometry(
  matrix,
  rankResult,
  cameraInput,
  viewport = { width: 540, height: 420 }
) {
  const rank = Math.max(0, Math.min(3, rankResult.rank ?? 0))
  const scene3D = projectScene3D(matrix, cameraInput, viewport)
  const { projectPoint, axisExtent, basisItems } = scene3D
  const displayVecs = basisItems.map((item) => item.vec3)

  let spanMode = 'origin'
  let planePatch = null
  let lineSpan = null

  if (rank === 3) {
    spanMode = 'volume'
  } else if (rank === 2) {
    spanMode = 'plane'
    const planeBasis = pickTwoIndependentBasis3D(
      displayVecs,
      rankResult.independentOriginalColumns
    )
    if (planeBasis) {
      const { u1, u2 } = planeBasis
      const half = axisExtent * 0.72
      const corners3 = [
        add3(scale3(u1, -half), scale3(u2, -half)),
        add3(scale3(u1, half), scale3(u2, -half)),
        add3(scale3(u1, half), scale3(u2, half)),
        add3(scale3(u1, -half), scale3(u2, half)),
      ]
      const projectedCorners = corners3.map(projectPoint)

      const gridLines3D = []
      const divs = 4
      for (let i = -divs; i <= divs; i += 1) {
        const offset = (i / divs) * half
        const aStart = projectPoint(add3(scale3(u1, offset), scale3(u2, -half)))
        const aEnd = projectPoint(add3(scale3(u1, offset), scale3(u2, half)))
        const bStart = projectPoint(add3(scale3(u1, -half), scale3(u2, offset)))
        const bEnd = projectPoint(add3(scale3(u1, half), scale3(u2, offset)))
        gridLines3D.push({ id: `pl-u-${i}`, p1: aStart, p2: aEnd, center: i === 0 })
        gridLines3D.push({ id: `pl-v-${i}`, p1: bStart, p2: bEnd, center: i === 0 })
      }

      planePatch = {
        corners: projectedCorners,
        pointsAttr: projectedCorners.map((p) => `${p.sx.toFixed(2)},${p.sy.toFixed(2)}`).join(' '),
        gridLines: gridLines3D,
      }
    }
  } else if (rank === 1) {
    spanMode = 'line'
    let leadVec = null
    if (
      Array.isArray(rankResult.independentOriginalColumns) &&
      rankResult.independentOriginalColumns.length > 0
    ) {
      const idx = rankResult.independentOriginalColumns[0]
      if (displayVecs[idx] && length3(displayVecs[idx]) > 0) {
        leadVec = displayVecs[idx]
      }
    }
    if (!leadVec) {
      for (const v of displayVecs) {
        if (!leadVec || length3(v) > length3(leadVec)) {
          leadVec = v
        }
      }
    }
    const len = leadVec ? length3(leadVec) : 0
    if (len > 0) {
      const u1 = scale3(leadVec, 1 / len)
      const reach = axisExtent * 0.92
      lineSpan = {
        start: projectPoint(scale3(u1, -reach)),
        end: projectPoint(scale3(u1, reach)),
      }
    }
  }

  const annotatedBasis = basisItems.map((item, idx) => ({
    ...item,
    color: idx === 0 ? '#22d3ee' : idx === 1 ? '#f59e0b' : '#22c55e',
    isPivotCol: rankResult.pivotColumns.includes(idx),
  }))

  return {
    dimension: 3,
    rank,
    nullity: rankResult.nullity,
    spanMode,
    showVolume: rank === 3,
    showPlane: rank === 2 && planePatch !== null,
    showLine: rank === 1 && lineSpan !== null,
    showOriginCollapse: rank === 0,
    scene3D: {
      ...scene3D,
      basisItems: annotatedBasis,
    },
    planePatch,
    lineSpan,
    title:
      rank === 3
        ? 'Rank 3 — Full 3D Volume Span (ℝ³)'
        : rank === 2
          ? 'Rank 2 — Collapsed to 2D Plane Subspace'
          : rank === 1
            ? 'Rank 1 — Collapsed to 1D Line Subspace'
            : 'Rank 0 — Collapsed to Origin {0}',
    subtitle:
      rank === 3
        ? 'Three linearly independent columns span a full 3D parallelepiped (nullity = 0).'
        : rank === 2
          ? 'One redundant direction flattens the 3D solid onto a 2D plane slicing ℝ³ (nullity = 1).'
          : rank === 1
            ? 'All transformed basis vectors lie along a single 1D line through the origin (nullity = 2).'
            : 'All basis vectors collapse onto the origin {0} (nullity = 3).',
  }
}

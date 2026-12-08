import { formatMathNumber } from '../math/numberFormat.js'
import {
  computeNiceTickStep,
  formatTickLabel,
  projectScene3D,
} from './geometry3D.js'

const BASIS_COLORS = ['#22d3ee', '#f59e0b', '#22c55e']

function applyP2(P, [y1, y2]) {
  return [P[0][0] * y1 + P[0][1] * y2, P[1][0] * y1 + P[1][1] * y2]
}

function applyP3(P, [y1, y2, y3]) {
  return [
    P[0][0] * y1 + P[0][1] * y2 + P[0][2] * y3,
    P[1][0] * y1 + P[1][1] * y2 + P[1][2] * y3,
    P[2][0] * y1 + P[2][1] * y2 + P[2][2] * y3,
  ]
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function length3(v) {
  return Math.hypot(v[0], v[1], v[2])
}

/**
 * Computes mathematically exact 2D conic level sets Q(x) = xᵀA_s x = c
 * rotated by orthogonal principal basis P = [q₁, q₂].
 * Handles bounded ellipses, unbounded hyperbolas + asymptotes,
 * parallel semidefinite lines, and flat zero forms with adaptive scaling.
 */
export function buildQuadratic2DGeometry(
  qfResult,
  viewport = { width: 460, height: 360 }
) {
  const { eigenvalues, matrixP, classification } = qfResult
  const l1 = eigenvalues[0]
  const l2 = eigenvalues[1]
  const q1 = [matrixP[0][0], matrixP[1][0]]
  const q2 = [matrixP[0][1], matrixP[1][1]]

  const abs1 = Math.abs(l1)
  const abs2 = Math.abs(l2)
  const maxLam = Math.max(abs1, abs2)

  // Normalized energy levels scaled cleanly to the matrix magnitude
  const cUnit = maxLam > 0 ? maxLam : 1
  const levelMultipliers = [0.35, 0.85, 1.55]

  const zeroCutoff = qfResult.hasNearZeroUncertainty ? 1e-11 * maxLam : 64 * Number.EPSILON * maxLam
  const isZero1 = abs1 === 0 || (qfResult.signs[0] === 0 && abs1 <= zeroCutoff)
  const isZero2 = abs2 === 0 || (qfResult.signs[1] === 0 && abs2 <= zeroCutoff)

  const curves = []
  let asymptotes = []
  let extent = 2.6

  if (
    !isZero1 &&
    !isZero2 &&
    (classification === 'positive-definite' || classification === 'negative-definite')
  ) {
    const color = classification === 'positive-definite' ? '#22d3ee' : '#ff7a6b'
    const levelSign = classification === 'positive-definite' ? 1 : -1

    // Cap extreme eccentricity display ratio gently while noting semi-axes accurately
    const aScale = Math.min(2.4, Math.sqrt(cUnit / abs1))
    const bScale = Math.min(2.4, Math.sqrt(cUnit / abs2))
    extent = Math.max(2.2, Math.max(aScale, bScale) * 1.45)

    for (const m of levelMultipliers) {
      const r1 = Math.min(extent * 0.9, Math.sqrt((m * cUnit) / abs1))
      const r2 = Math.min(extent * 0.9, Math.sqrt((m * cUnit) / abs2))
      const ptsWorld = []
      const steps = 64
      for (let k = 0; k <= steps; k += 1) {
        const theta = (k / steps) * 2 * Math.PI
        ptsWorld.push(applyP2(matrixP, [r1 * Math.cos(theta), r2 * Math.sin(theta)]))
      }
      curves.push({
        id: `ellipse-${m}`,
        closed: true,
        color,
        levelValue: levelSign * m * cUnit,
        levelLabel: `Q = ${formatMathNumber(levelSign * m * cUnit, 3)}`,
        ptsWorld,
      })
    }
  } else if (classification === 'indefinite' && !isZero1 && !isZero2) {
    // Indefinite: l1 > 0, l2 < 0 (sorted descending!)
    extent = 2.8
    const posCoeff = abs1
    const negCoeff = abs2
    const tMax = 1.45

    for (const m of [0.35, 0.95]) {
      const cVal = m * cUnit
      const a = Math.min(2.2, Math.sqrt(cVal / posCoeff))
      const b = Math.min(2.2, Math.sqrt(cVal / negCoeff))

      // Positive level Q = +c (cyan): ±a cosh t along q1
      for (const sgn of [1, -1]) {
        const ptsWorld = []
        for (let k = -24; k <= 24; k += 1) {
          const t = (k / 24) * tMax
          const y1 = sgn * a * Math.cosh(t)
          const y2 = b * Math.sinh(t)
          if (Math.hypot(y1, y2) <= extent * 1.15) {
            ptsWorld.push(applyP2(matrixP, [y1, y2]))
          }
        }
        if (ptsWorld.length >= 2) {
          curves.push({
            id: `hyp-pos-${m}-${sgn}`,
            closed: false,
            color: '#22d3ee',
            levelValue: cVal,
            levelLabel: sgn === 1 ? `Q = +${formatMathNumber(cVal, 3)}` : '',
            ptsWorld,
          })
        }
      }

      // Negative level Q = -c (coral): ±b cosh t along q2
      for (const sgn of [1, -1]) {
        const ptsWorld = []
        for (let k = -24; k <= 24; k += 1) {
          const t = (k / 24) * tMax
          const y1 = a * Math.sinh(t)
          const y2 = sgn * b * Math.cosh(t)
          if (Math.hypot(y1, y2) <= extent * 1.15) {
            ptsWorld.push(applyP2(matrixP, [y1, y2]))
          }
        }
        if (ptsWorld.length >= 2) {
          curves.push({
            id: `hyp-neg-${m}-${sgn}`,
            closed: false,
            color: '#ff7a6b',
            levelValue: -cVal,
            levelLabel: sgn === 1 ? `Q = −${formatMathNumber(cVal, 3)}` : '',
            ptsWorld,
          })
        }
      }
    }

    // Asymptotes Q = 0: y2 = ± sqrt(l1 / |l2|) y1
    const slope = Math.sqrt(posCoeff / negCoeff)
    const spanY1 = Math.min(extent, extent / Math.max(0.4, slope))
    asymptotes = [1, -1].map((sgn, idx) => ({
      id: `asym-${idx}`,
      start: applyP2(matrixP, [-spanY1, -sgn * slope * spanY1]),
      end: applyP2(matrixP, [spanY1, sgn * slope * spanY1]),
    }))
  } else if (
    classification === 'positive-semidefinite' ||
    classification === 'negative-semidefinite'
  ) {
    // One nonzero eigenvalue, one zero eigenvalue -> parallel level lines
    extent = 2.6
    const nonzeroFirst = !isZero1
    const lamNZ = nonzeroFirst ? abs1 : abs2
    const isPos = classification === 'positive-semidefinite'
    const color = isPos ? '#22d3ee' : '#ff7a6b'

    for (const m of [0.35, 1.0]) {
      const cVal = m * cUnit
      const d = Math.min(2.1, Math.sqrt(cVal / lamNZ))
      for (const sgn of [1, -1]) {
        const pts =
          nonzeroFirst
            ? [
                applyP2(matrixP, [sgn * d, -extent * 0.95]),
                applyP2(matrixP, [sgn * d, extent * 0.95]),
              ]
            : [
                applyP2(matrixP, [-extent * 0.95, sgn * d]),
                applyP2(matrixP, [extent * 0.95, sgn * d]),
              ]
        curves.push({
          id: `semi-${m}-${sgn}`,
          closed: false,
          color,
          levelValue: isPos ? cVal : -cVal,
          levelLabel: sgn === 1 ? `Q = ${isPos ? '+' : '−'}${formatMathNumber(cVal, 3)}` : '',
          ptsWorld: pts,
        })
      }
    }

    // Null valley / ridge Q = 0
    asymptotes = [
      {
        id: 'null-axis',
        start: nonzeroFirst
          ? applyP2(matrixP, [0, -extent * 0.95])
          : applyP2(matrixP, [-extent * 0.95, 0]),
        end: nonzeroFirst
          ? applyP2(matrixP, [0, extent * 0.95])
          : applyP2(matrixP, [extent * 0.95, 0]),
      },
    ]
  }

  const tickStep = computeNiceTickStep(extent)
  const bound = Math.max(tickStep * 2, Math.ceil(extent / tickStep) * tickStep)

  const width = viewport.width
  const height = viewport.height
  const pad = 34
  const plotSpan = Math.min(width, height) - pad * 2
  const pxScale = plotSpan / (bound * 2)
  const originX = width * 0.5
  const originY = height * 0.5

  const toSvg = ([x, y]) => ({
    sx: originX + x * pxScale,
    sy: originY - y * pxScale,
  })

  const gridLines = []
  const steps = Math.round(bound / tickStep)
  for (let i = -steps; i <= steps; i += 1) {
    const val = i * tickStep
    const isAxis = i === 0
    const vStart = toSvg([val, -bound])
    const vEnd = toSvg([val, bound])
    const hStart = toSvg([-bound, val])
    const hEnd = toSvg([bound, val])
    gridLines.push({ id: `v-${i}`, x1: vStart.sx, y1: vStart.sy, x2: vEnd.sx, y2: vEnd.sy, isAxis })
    gridLines.push({ id: `h-${i}`, x1: hStart.sx, y1: hStart.sy, x2: hEnd.sx, y2: hEnd.sy, isAxis })
  }

  const ticks = []
  for (let i = -steps; i <= steps; i += 1) {
    if (i === 0) continue
    const val = i * tickStep
    const tx = toSvg([val, 0])
    const ty = toSvg([0, val])
    ticks.push({ id: `tx-${i}`, x: tx.sx, y: tx.sy + 14, label: formatTickLabel(val) })
    ticks.push({
      id: `ty-${i}`,
      x: ty.sx - 10,
      y: ty.sy + 4,
      label: formatTickLabel(val),
      anchor: 'end',
    })
  }

  return {
    dimension: 2,
    classification,
    isBounded: classification === 'positive-definite' || classification === 'negative-definite',
    origin: toSvg([0, 0]),
    gridLines,
    ticks,
    curves: curves.map((curve) => ({
      ...curve,
      svgPoints: curve.ptsWorld.map(toSvg),
    })),
    asymptotes: asymptotes.map((a) => ({
      id: a.id,
      start: toSvg(a.start),
      end: toSvg(a.end),
    })),
    principalAxes: [
      {
        id: 'q1',
        label: `q₁ (λ₁=${formatMathNumber(l1, 3)})`,
        color: '#22d3ee',
        tip: toSvg([q1[0] * (bound * 0.72), q1[1] * (bound * 0.72)]),
        negTip: toSvg([-q1[0] * (bound * 0.72), -q1[1] * (bound * 0.72)]),
      },
      {
        id: 'q2',
        label: `q₂ (λ₂=${formatMathNumber(l2, 3)})`,
        color: '#f59e0b',
        tip: toSvg([q2[0] * (bound * 0.72), q2[1] * (bound * 0.72)]),
        negTip: toSvg([-q2[0] * (bound * 0.72), -q2[1] * (bound * 0.72)]),
      },
    ],
  }
}

function buildQuadMeshFaces(uSteps, vSteps, evalPoint3D, baseColor, projectPoint) {
  const faces = []
  const lightDir = [-0.36, 0.54, 0.76]
  const lLen = length3(lightDir)
  const normLight = lightDir.map((c) => c / lLen)

  for (let i = 0; i < uSteps; i += 1) {
    for (let j = 0; j < vSteps; j += 1) {
      const p00 = evalPoint3D(i, j)
      const p10 = evalPoint3D(i + 1, j)
      const p11 = evalPoint3D(i + 1, j + 1)
      const p01 = evalPoint3D(i, j + 1)

      const s00 = projectPoint(p00)
      const s10 = projectPoint(p10)
      const s11 = projectPoint(p11)
      const s01 = projectPoint(p01)

      const e1 = sub3(p10, p00)
      const e2 = sub3(p01, p00)
      const normal = cross3(e1, e2)
      const nLen = length3(normal)
      const unitN = nLen > 1e-12 ? normal.map((c) => c / nLen) : [0, 0, 1]
      const shade = 0.42 + 0.58 * Math.abs(dot3(unitN, normLight))

      const avgDepth = (s00.depth + s10.depth + s11.depth + s01.depth) * 0.25

      faces.push({
        id: `qface-${i}-${j}-${baseColor}`,
        depth: avgDepth,
        pointsAttr: `${s00.sx.toFixed(1)},${s00.sy.toFixed(1)} ${s10.sx.toFixed(1)},${s10.sy.toFixed(1)} ${s11.sx.toFixed(1)},${s11.sy.toFixed(1)} ${s01.sx.toFixed(1)},${s01.sy.toFixed(1)}`,
        fillColor: baseColor,
        fillOpacity: Math.min(0.45, Math.max(0.14, shade * 0.42)),
        strokeColor: baseColor,
        strokeOpacity: 0.36,
      })
    }
  }

  return faces.sort((a, b) => a.depth - b.depth)
}

/**
 * Pure 3D quadratic level-surface geometry builder (Q(x) = ±c) rotated cleanly
 * by orthonormal matrix P = [q₁, q₂, q₃], reusing `projectScene3D` camera math.
 */
export function buildQuadratic3DGeometry(
  qfResult,
  cameraInput,
  viewport = { width: 540, height: 420 }
) {
  // Calibrated reference box [±2.2] keeps surface framed cleanly across all magnitudes
  const refBox = [
    [2.1, 0, 0],
    [0, 2.1, 0],
    [0, 0, 2.1],
  ]
  const scene3D = projectScene3D(refBox, cameraInput, viewport)
  const { projectPoint } = scene3D

  const { eigenvalues, signs, matrixP, classification } = qfResult
  const absEigs = eigenvalues.map((l) => Math.abs(l))
  const maxLam = Math.max(1e-12, ...absEigs)

  // Match sign counts: nPositive, nNegative, nZero
  const posIdx = []
  const negIdx = []
  const zeroIdx = []
  signs.forEach((s, idx) => {
    if (s > 0) posIdx.push(idx)
    else if (s < 0) negIdx.push(idx)
    else zeroIdx.push(idx)
  })

  let surfaceType = 'zero-form'
  let surfaceLabel = 'Zero Surface (Q(x) ≡ 0)'
  let isBounded = false
  let faces = []

  const clampSemiAxis = (lamAbs) =>
    Math.min(2.15, Math.max(0.35, Math.sqrt(maxLam / Math.max(1e-12, lamAbs)) * 1.15))

  if (zeroIdx.length === 0 && (posIdx.length === 3 || negIdx.length === 3)) {
    surfaceType = 'ellipsoid'
    surfaceLabel =
      posIdx.length === 3
        ? 'Bounded Ellipsoid (Positive Definite)'
        : 'Bounded Inverted Ellipsoid (Negative Definite)'
    isBounded = true
    const a = clampSemiAxis(absEigs[0])
    const b = clampSemiAxis(absEigs[1])
    const c = clampSemiAxis(absEigs[2])
    const uSteps = 18
    const vSteps = 10
    const color = posIdx.length === 3 ? '#22d3ee' : '#ff7a6b'

    faces = buildQuadMeshFaces(
      uSteps,
      vSteps,
      (i, j) => {
        const u = (i / uSteps) * 2 * Math.PI
        const v = -Math.PI * 0.5 + (j / vSteps) * Math.PI
        const y = [
          a * Math.cos(v) * Math.cos(u),
          b * Math.cos(v) * Math.sin(u),
          c * Math.sin(v),
        ]
        return applyP3(matrixP, y)
      },
      color,
      projectPoint
    )
  } else if (zeroIdx.length === 0 && (posIdx.length === 2 || negIdx.length === 2)) {
    surfaceType = 'one-sheet-hyperboloid'
    surfaceLabel = 'One-Sheet Hyperboloid (Indefinite, Unbounded)'
    isBounded = false

    const samePair = posIdx.length === 2 ? posIdx : negIdx
    const diffSingle = posIdx.length === 2 ? negIdx[0] : posIdx[0]
    const color = posIdx.length === 2 ? '#22d3ee' : '#ff7a6b'

    const a = clampSemiAxis(absEigs[samePair[0]])
    const b = clampSemiAxis(absEigs[samePair[1]])
    const c = clampSemiAxis(absEigs[diffSingle]) * 0.85

    const uSteps = 18
    const vSteps = 10
    const vMax = 1.0

    faces = buildQuadMeshFaces(
      uSteps,
      vSteps,
      (i, j) => {
        const u = (i / uSteps) * 2 * Math.PI
        const v = -vMax + (j / vSteps) * (2 * vMax)
        const y = [0, 0, 0]
        y[samePair[0]] = a * Math.cosh(v) * Math.cos(u)
        y[samePair[1]] = b * Math.cosh(v) * Math.sin(u)
        y[diffSingle] = c * Math.sinh(v)
        return applyP3(matrixP, y)
      },
      color,
      projectPoint
    )
  } else if (zeroIdx.length === 0 && (posIdx.length === 1 || negIdx.length === 1)) {
    surfaceType = 'two-sheet-hyperboloid'
    surfaceLabel = 'Two-Sheet Hyperboloid (Indefinite, Unbounded)'
    isBounded = false

    const single = posIdx.length === 1 ? posIdx[0] : negIdx[0]
    const pair = posIdx.length === 1 ? negIdx : posIdx
    const color = posIdx.length === 1 ? '#22d3ee' : '#ff7a6b'

    const a = clampSemiAxis(absEigs[single]) * 0.72
    const b = clampSemiAxis(absEigs[pair[0]]) * 0.9
    const c = clampSemiAxis(absEigs[pair[1]]) * 0.9

    const uSteps = 16
    const vSteps = 6
    const vMax = 1.05

    const sheet1 = buildQuadMeshFaces(
      uSteps,
      vSteps,
      (i, j) => {
        const u = (i / uSteps) * 2 * Math.PI
        const v = (j / vSteps) * vMax
        const y = [0, 0, 0]
        y[single] = a * Math.cosh(v)
        y[pair[0]] = b * Math.sinh(v) * Math.cos(u)
        y[pair[1]] = c * Math.sinh(v) * Math.sin(u)
        return applyP3(matrixP, y)
      },
      color,
      projectPoint
    )
    const sheet2 = buildQuadMeshFaces(
      uSteps,
      vSteps,
      (i, j) => {
        const u = (i / uSteps) * 2 * Math.PI
        const v = (j / vSteps) * vMax
        const y = [0, 0, 0]
        y[single] = -a * Math.cosh(v)
        y[pair[0]] = b * Math.sinh(v) * Math.cos(u)
        y[pair[1]] = c * Math.sinh(v) * Math.sin(u)
        return applyP3(matrixP, y)
      },
      color,
      projectPoint
    )
    faces = [...sheet1, ...sheet2].sort((f1, f2) => f1.depth - f2.depth)
  } else if (zeroIdx.length === 1) {
    const zAxis = zeroIdx[0]
    const nz = [0, 1, 2].filter((idx) => idx !== zAxis)
    const sameSign = signs[nz[0]] === signs[nz[1]]

    isBounded = false
    if (sameSign) {
      surfaceType = 'elliptic-cylinder'
      surfaceLabel = `${signs[nz[0]] > 0 ? 'Positive' : 'Negative'} Semidefinite Elliptic Cylinder (Degenerate, Unbounded)`
      const a = clampSemiAxis(absEigs[nz[0]])
      const b = clampSemiAxis(absEigs[nz[1]])
      const color = signs[nz[0]] > 0 ? '#22d3ee' : '#ff7a6b'
      faces = buildQuadMeshFaces(
        18,
        6,
        (i, j) => {
          const u = (i / 18) * 2 * Math.PI
          const v = -1.6 + (j / 6) * 3.2
          const y = [0, 0, 0]
          y[nz[0]] = a * Math.cos(u)
          y[nz[1]] = b * Math.sin(u)
          y[zAxis] = v
          return applyP3(matrixP, y)
        },
        color,
        projectPoint
      )
    } else {
      surfaceType = 'hyperbolic-cylinder'
      surfaceLabel = 'Hyperbolic Cylinder Saddle (Indefinite + Null Direction, Unbounded)'
      const a = clampSemiAxis(absEigs[nz[0]])
      const b = clampSemiAxis(absEigs[nz[1]])
      const b1 = buildQuadMeshFaces(
        10,
        6,
        (i, j) => {
          const u = -1.1 + (i / 10) * 2.2
          const v = -1.5 + (j / 6) * 3.0
          const y = [0, 0, 0]
          y[nz[0]] = a * Math.cosh(u) * 0.65
          y[nz[1]] = b * Math.sinh(u) * 0.65
          y[zAxis] = v
          return applyP3(matrixP, y)
        },
        '#f59e0b',
        projectPoint
      )
      const b2 = buildQuadMeshFaces(
        10,
        6,
        (i, j) => {
          const u = -1.1 + (i / 10) * 2.2
          const v = -1.5 + (j / 6) * 3.0
          const y = [0, 0, 0]
          y[nz[0]] = -a * Math.cosh(u) * 0.65
          y[nz[1]] = b * Math.sinh(u) * 0.65
          y[zAxis] = v
          return applyP3(matrixP, y)
        },
        '#f59e0b',
        projectPoint
      )
      faces = [...b1, ...b2].sort((f1, f2) => f1.depth - f2.depth)
    }
  } else if (zeroIdx.length === 2) {
    surfaceType = 'parallel-planes'
    surfaceLabel = 'Parallel Planes (Rank 1 Degenerate Semidefinite Form, Unbounded)'
    isBounded = false
    const nzAxis = [0, 1, 2].find((idx) => signs[idx] !== 0) ?? 0
    const zAxes = [0, 1, 2].filter((idx) => idx !== nzAxis)
    const offset = clampSemiAxis(absEigs[nzAxis]) * 0.75
    const color = signs[nzAxis] > 0 ? '#22d3ee' : '#ff7a6b'

    const planeA = buildQuadMeshFaces(
      2,
      2,
      (i, j) => {
        const y = [0, 0, 0]
        y[nzAxis] = offset
        y[zAxes[0]] = -1.7 + (i / 2) * 3.4
        y[zAxes[1]] = -1.7 + (j / 2) * 3.4
        return applyP3(matrixP, y)
      },
      color,
      projectPoint
    )
    const planeB = buildQuadMeshFaces(
      2,
      2,
      (i, j) => {
        const y = [0, 0, 0]
        y[nzAxis] = -offset
        y[zAxes[0]] = -1.7 + (i / 2) * 3.4
        y[zAxes[1]] = -1.7 + (j / 2) * 3.4
        return applyP3(matrixP, y)
      },
      color,
      projectPoint
    )
    faces = [...planeA, ...planeB].sort((f1, f2) => f1.depth - f2.depth)
  }

  const principalAxes = [0, 1, 2].map((idx) => {
    const col = [matrixP[0][idx], matrixP[1][idx], matrixP[2][idx]]
    const reach = 2.05
    return {
      id: `qaxis-${idx}`,
      label: `q_${idx + 1} (λ=${formatMathNumber(eigenvalues[idx], 3)})`,
      color: BASIS_COLORS[idx],
      neg: projectPoint(col.map((c) => -c * reach)),
      pos: projectPoint(col.map((c) => c * reach)),
    }
  })

  return {
    dimension: 3,
    classification,
    surfaceType,
    surfaceLabel,
    isBounded,
    scene3D,
    faces,
    principalAxes,
  }
}

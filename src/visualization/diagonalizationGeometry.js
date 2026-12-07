import { formatMathNumber } from '../math/numberFormat.js'
import {
  computeNiceTickStep,
  formatTickLabel,
  normalizeVectorsForDisplay,
  projectScene3D,
} from './geometry3D.js'

const BASIS_COLORS = ['#22d3ee', '#f59e0b', '#22c55e']

function length3(v) {
  return Math.hypot(v[0], v[1], v[2])
}

function scale3(v, s) {
  return [v[0] * s, v[1] * s, v[2] * s]
}

function add3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

/**
 * Pure 2D geometry builder for Diagonalization A = P D P⁻¹ visualization.
 * Compares standard basis {ê₁, ê₂}, eigenbasis P = [v₁, v₂], diagonal stretch D,
 * and action on a non-trivial probe vector x = P y -> P D y = A x.
 * Never fabricates fake real P/D geometry for complex-only or defective matrices.
 */
export function buildDiagonalization2DGeometry(
  matrix,
  diagResult,
  viewport = { width: 460, height: 360 }
) {
  const rawStandardTransformed = [
    [matrix[0][0], matrix[1][0]],
    [matrix[0][1], matrix[1][1]],
  ]
  const normInfo = normalizeVectorsForDisplay(rawStandardTransformed)
  const scaleFactor = normInfo.scaleFactor

  const isRealDiag = Boolean(diagResult?.isDiagonalizableOverR)
  let eigenBasisItems = []
  let probe = null

  if (isRealDiag && diagResult.matrixP && diagResult.matrixD) {
    const v1 = [diagResult.matrixP[0][0].re, diagResult.matrixP[1][0].re]
    const v2 = [diagResult.matrixP[0][1].re, diagResult.matrixP[1][1].re]
    const l1 = diagResult.matrixD[0][0].re
    const l2 = diagResult.matrixD[1][1].re

    const dv1Scaled = [v1[0] * l1 * scaleFactor, v1[1] * l1 * scaleFactor]
    const dv2Scaled = [v2[0] * l2 * scaleFactor, v2[1] * l2 * scaleFactor]

    eigenBasisItems = [
      {
        id: 'v1',
        label: 'v₁',
        scaledLabel: `λ₁v₁ (λ=${formatMathNumber(l1, 4)})`,
        lambda: l1,
        unit: v1,
        scaled: dv1Scaled,
        color: BASIS_COLORS[0],
      },
      {
        id: 'v2',
        label: 'v₂',
        scaledLabel: `λ₂v₂ (λ=${formatMathNumber(l2, 4)})`,
        lambda: l2,
        unit: v2,
        scaled: dv2Scaled,
        color: BASIS_COLORS[1],
      },
    ]

    // Probe vector constructed strictly inside span{v1, v2} so both eigen-coordinates are nonzero
    const y1 = 0.85
    const y2 = 0.6
    const xRaw = [y1 * v1[0] + y2 * v2[0], y1 * v1[1] + y2 * v2[1]]
    const axScaled = [
      (y1 * l1 * v1[0] + y2 * l2 * v2[0]) * scaleFactor,
      (y1 * l1 * v1[1] + y2 * l2 * v2[1]) * scaleFactor,
    ]
    probe = {
      yCoords: [y1, y2],
      dyCoords: [y1 * l1, y2 * l2],
      xVec: xRaw,
      axScaledVec: axScaled,
      pComp1: [y1 * v1[0], y1 * v1[1]],
      pComp2: [y2 * v2[0], y2 * v2[1]],
      dpComp1: [y1 * l1 * v1[0] * scaleFactor, y1 * l1 * v1[1] * scaleFactor],
      dpComp2: [y2 * l2 * v2[0] * scaleFactor, y2 * l2 * v2[1] * scaleFactor],
    }
  }

  let maxCoord = 2.2
  for (const b of rawStandardTransformed) {
    maxCoord = Math.max(
      maxCoord,
      Math.abs(b[0] * scaleFactor),
      Math.abs(b[1] * scaleFactor)
    )
  }
  for (const item of eigenBasisItems) {
    maxCoord = Math.max(
      maxCoord,
      Math.abs(item.unit[0]),
      Math.abs(item.unit[1]),
      Math.abs(item.scaled[0]),
      Math.abs(item.scaled[1])
    )
  }
  if (probe) {
    maxCoord = Math.max(
      maxCoord,
      Math.abs(probe.xVec[0]),
      Math.abs(probe.xVec[1]),
      Math.abs(probe.axScaledVec[0]),
      Math.abs(probe.axScaledVec[1])
    )
  }

  const tickStep = computeNiceTickStep(maxCoord * 1.15)
  const bound = Math.max(
    tickStep * 2,
    Math.ceil((maxCoord * 1.15) / tickStep) * tickStep
  )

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
    isRealDiagonalizable: isRealDiag,
    diagonalizationType: diagResult?.diagonalizationType,
    isNormalized: normInfo.isNormalized,
    origin: toSvg([0, 0]),
    gridLines,
    ticks,
    standardBasis: [
      { id: 'e1', label: 'ê₁', tip: toSvg([1, 0]) },
      { id: 'e2', label: 'ê₂', tip: toSvg([0, 1]) },
    ],
    eigenBasis: eigenBasisItems.map((item) => {
      const len = Math.hypot(item.unit[0], item.unit[1])
      const ux = len > 0 ? item.unit[0] / len : 1
      const uy = len > 0 ? item.unit[1] / len : 0
      const reach = bound * 1.1
      return {
        ...item,
        unitTip: toSvg(item.unit),
        scaledTip: toSvg(item.scaled),
        lineStart: toSvg([-ux * reach, -uy * reach]),
        lineEnd: toSvg([ux * reach, uy * reach]),
      }
    }),
    probe: probe
      ? {
          ...probe,
          xTip: toSvg(probe.xVec),
          axTip: toSvg(probe.axScaledVec),
          comp1Tip: toSvg(probe.pComp1),
          comp2Tip: toSvg(probe.pComp2),
          dComp1Tip: toSvg(probe.dpComp1),
          dComp2Tip: toSvg(probe.dpComp2),
        }
      : null,
  }
}

/**
 * Pure 3D geometry builder for Diagonalization A = P D P⁻¹ visualization.
 * Reuses `projectScene3D` from `geometry3D.js`.
 */
export function buildDiagonalization3DGeometry(
  matrix,
  diagResult,
  cameraInput,
  viewport = { width: 540, height: 420 }
) {
  const scene3D = projectScene3D(matrix, cameraInput, viewport)
  const rawBasis = [
    [matrix[0][0], matrix[1][0], matrix[2][0]],
    [matrix[0][1], matrix[1][1], matrix[2][1]],
    [matrix[0][2], matrix[1][2], matrix[2][2]],
  ]
  const normInfo = normalizeVectorsForDisplay(rawBasis)
  const scaleFactor = normInfo.scaleFactor
  const { projectPoint, axisExtent } = scene3D

  const isRealDiag = Boolean(diagResult?.isDiagonalizableOverR)
  let eigenBasis = []
  let probe = null

  if (isRealDiag && diagResult.matrixP && diagResult.matrixD) {
    const vecs = [0, 1, 2].map((col) => [
      diagResult.matrixP[0][col].re,
      diagResult.matrixP[1][col].re,
      diagResult.matrixP[2][col].re,
    ])
    const lambdas = [0, 1, 2].map((i) => diagResult.matrixD[i][i].re)

    eigenBasis = vecs.map((v, idx) => {
      const len = length3(v)
      const dir = len > 0 ? scale3(v, 1 / len) : [1, 0, 0]
      const reach = axisExtent * 0.84
      const scaled = scale3(v, lambdas[idx] * scaleFactor)
      return {
        id: `v${idx + 1}`,
        label: `v_${idx + 1}`,
        scaledLabel: `λ_${idx + 1}v_${idx + 1} (${formatMathNumber(lambdas[idx], 4)})`,
        lambda: lambdas[idx],
        unit: v,
        color: BASIS_COLORS[idx],
        unitTip: projectPoint(v),
        scaledTip: projectPoint(scaled),
        lineStart: projectPoint(scale3(dir, -reach)),
        lineEnd: projectPoint(scale3(dir, reach)),
      }
    })

    const weights = [0.7, 0.55, 0.45]
    const xVec = add3(
      add3(scale3(vecs[0], weights[0]), scale3(vecs[1], weights[1])),
      scale3(vecs[2], weights[2])
    )
    const axScaled = add3(
      add3(
        scale3(vecs[0], weights[0] * lambdas[0] * scaleFactor),
        scale3(vecs[1], weights[1] * lambdas[1] * scaleFactor)
      ),
      scale3(vecs[2], weights[2] * lambdas[2] * scaleFactor)
    )

    probe = {
      yCoords: weights,
      xTip: projectPoint(xVec),
      axTip: projectPoint(axScaled),
    }
  }

  return {
    dimension: 3,
    isRealDiagonalizable: isRealDiag,
    diagonalizationType: diagResult?.diagonalizationType,
    scene3D,
    eigenBasis,
    probe,
  }
}

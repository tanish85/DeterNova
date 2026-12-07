import { formatComplexNumber, formatMathNumber } from '../math/numberFormat.js'
import {
  computeNiceTickStep,
  formatTickLabel,
  normalizeVectorsForDisplay,
  projectScene3D,
} from './geometry3D.js'

const EIGEN_COLORS = ['#22d3ee', '#f59e0b', '#22c55e']

function length3(v) {
  return Math.hypot(v[0], v[1], v[2])
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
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

/**
 * Pure 2D geometric representation of eigenvalues & eigenvectors for 2×2 matrices.
 * - Real eigenvalues: invariant eigenspace lines, unit eigenvectors v, transformed Av = λv,
 *   scaling & negative direction reversal markers.
 * - Complex conjugate pair: never draws fake real eigenvectors; instead renders transformed
 *   standard basis Aê₁, Aê₂ to illustrate rotation-scaling with no real invariant line.
 */
export function buildEigen2DGeometry(
  matrix,
  decomposition,
  viewport = { width: 460, height: 360 }
) {
  const rawBasisCols = [
    [matrix[0][0], matrix[1][0]],
    [matrix[0][1], matrix[1][1]],
  ]

  const normBasis = normalizeVectorsForDisplay(rawBasisCols)
  const scaleFactor = normBasis.scaleFactor

  const realEigenEntries = []
  const complexEigenEntries = []

  decomposition.eigenspaces.forEach((space, eigIdx) => {
    const color = EIGEN_COLORS[eigIdx % EIGEN_COLORS.length]
    if (!space.isReal) {
      complexEigenEntries.push({
        eigenvalueIndex: eigIdx,
        eigenvalue: space.eigenvalue,
        label: `λ_${eigIdx + 1} = ${formatComplexNumber(space.eigenvalue, 5)}`,
        color,
      })
      return
    }

    const lambda = space.eigenvalue.re
    space.vectors.forEach((vItem, vecIdx) => {
      const unitVec = [vItem.vector[0].re, vItem.vector[1].re]
      const rawTransformed = [lambda * unitVec[0], lambda * unitVec[1]]
      const scaledTransformed = [
        rawTransformed[0] * scaleFactor,
        rawTransformed[1] * scaleFactor,
      ]
      realEigenEntries.push({
        id: `eig-${eigIdx}-${vecIdx}`,
        eigenvalueIndex: eigIdx,
        vecIdx,
        lambda,
        lambdaLabel: formatMathNumber(lambda, 5),
        color,
        unitVec,
        rawTransformed,
        scaledTransformed,
        isReversed: lambda < 0,
        collapsesToOrigin: lambda === 0,
        isFullPlane: space.geometricMultiplicity === 2,
      })
    })
  })

  const dBasis = rawBasisCols.map(([x, y]) => [x * scaleFactor, y * scaleFactor])

  let maxCoord = 2.4
  for (const b of dBasis) {
    maxCoord = Math.max(maxCoord, Math.abs(b[0]), Math.abs(b[1]))
  }
  for (const item of realEigenEntries) {
    maxCoord = Math.max(
      maxCoord,
      Math.abs(item.unitVec[0]),
      Math.abs(item.unitVec[1]),
      Math.abs(item.scaledTransformed[0]),
      Math.abs(item.scaledTransformed[1])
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
  const basisVectors = [
    {
      id: 'e1',
      label: 'ê₁',
      transformedLabel: 'Aê₁',
      origTip: toSvg([1, 0]),
      transTip: toSvg(dBasis[0]),
      rawTrans: rawBasisCols[0],
      color: '#71717a',
    },
    {
      id: 'e2',
      label: 'ê₂',
      transformedLabel: 'Aê₂',
      origTip: toSvg([0, 1]),
      transTip: toSvg(dBasis[1]),
      rawTrans: rawBasisCols[1],
      color: '#a1a1aa',
    },
  ]

  const eigenItems = realEigenEntries.map((entry) => {
    const len = Math.hypot(entry.unitVec[0], entry.unitVec[1])
    const ux = len > 0 ? entry.unitVec[0] / len : 1
    const uy = len > 0 ? entry.unitVec[1] / len : 0
    const rayReach = bound * 1.15

    return {
      ...entry,
      lineStart: toSvg([-ux * rayReach, -uy * rayReach]),
      lineEnd: toSvg([ux * rayReach, uy * rayReach]),
      origTip: toSvg(entry.unitVec),
      transTip: toSvg(entry.scaledTransformed),
    }
  })

  const hasComplexEigenvalues = decomposition.hasComplexEigenvalues
  const isFullPlaneEigenspace =
    !hasComplexEigenvalues &&
    decomposition.eigenspaces.length === 1 &&
    decomposition.eigenspaces[0].geometricMultiplicity === 2

  return {
    dimension: 2,
    hasComplexEigenvalues,
    isFullPlaneEigenspace,
    isNormalized: normBasis.isNormalized,
    bound,
    tickStep,
    origin: originSvg,
    gridLines,
    ticks,
    basisVectors,
    eigenItems,
    complexEigenEntries,
  }
}

/**
 * Pure 3D eigenvector & invariant-subspace geometry builder, reusing `projectScene3D`
 * from `geometry3D.js`.
 * - Draws real unit eigenvectors v, transformed vectors Av = λv, and invariant line spans.
 * - For complex conjugate pairs (α ± βi), never draws fake real vectors; optionally
 *   projects the mathematically exact 2D real invariant rotation-scaling plane span{Re(w), Im(w)}.
 */
export function buildEigen3DGeometry(
  matrix,
  decomposition,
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

  const eigenItems = []
  let complexInvariantPlane = null
  const complexEigenEntries = []

  decomposition.eigenspaces.forEach((space, eigIdx) => {
    const color = EIGEN_COLORS[eigIdx % EIGEN_COLORS.length]
    if (!space.isReal) {
      complexEigenEntries.push({
        eigenvalueIndex: eigIdx,
        eigenvalue: space.eigenvalue,
        label: `λ_${eigIdx + 1} = ${formatComplexNumber(space.eigenvalue, 5)}`,
        color,
      })

      // Build exact real invariant 2D rotation plane from the first complex eigenvector w = u + i*q
      if (!complexInvariantPlane && space.eigenvalue.im > 0 && space.vectors.length > 0) {
        const w = space.vectors[0].vector
        const u = [w[0].re, w[1].re, w[2].re]
        const q = [w[0].im, w[1].im, w[2].im]
        const lenU = length3(u)

        if (lenU > 1e-12) {
          const e1 = scale3(u, 1 / lenU)
          const qOrth = sub3(q, scale3(e1, dot3(q, e1)))
          const lenQ = length3(qOrth)
          if (lenQ > 1e-12) {
            const e2 = scale3(qOrth, 1 / lenQ)
            const half = axisExtent * 0.68
            const corners = [
              add3(scale3(e1, -half), scale3(e2, -half)),
              add3(scale3(e1, half), scale3(e2, -half)),
              add3(scale3(e1, half), scale3(e2, half)),
              add3(scale3(e1, -half), scale3(e2, half)),
            ].map(projectPoint)

            const planeGrid = []
            const divs = 4
            for (let i = -divs; i <= divs; i += 1) {
              const offset = (i / divs) * half
              planeGrid.push({
                id: `cplane-u-${i}`,
                p1: projectPoint(add3(scale3(e1, offset), scale3(e2, -half))),
                p2: projectPoint(add3(scale3(e1, offset), scale3(e2, half))),
                center: i === 0,
              })
              planeGrid.push({
                id: `cplane-v-${i}`,
                p1: projectPoint(add3(scale3(e1, -half), scale3(e2, offset))),
                p2: projectPoint(add3(scale3(e1, half), scale3(e2, offset))),
                center: i === 0,
              })
            }

            complexInvariantPlane = {
              eigenvalueLabel: `${formatComplexNumber(space.eigenvalue, 4)} & conj`,
              pointsAttr: corners
                .map((p) => `${p.sx.toFixed(2)},${p.sy.toFixed(2)}`)
                .join(' '),
              gridLines: planeGrid,
            }
          }
        }
      }
      return
    }

    const lambda = space.eigenvalue.re
    space.vectors.forEach((vItem, vecIdx) => {
      const unitVec = [vItem.vector[0].re, vItem.vector[1].re, vItem.vector[2].re]
      const len = length3(unitVec)
      if (len === 0) return

      const dir = scale3(unitVec, 1 / len)
      const rayReach = axisExtent * 0.88
      const scaledTransformed = scale3(unitVec, lambda * scaleFactor)

      eigenItems.push({
        id: `eig3d-${eigIdx}-${vecIdx}`,
        eigenvalueIndex: eigIdx,
        vecIdx,
        lambda,
        lambdaLabel: formatMathNumber(lambda, 4),
        color,
        unitVec,
        rawTransformed: scale3(unitVec, lambda),
        origTip: projectPoint(unitVec),
        transTip: projectPoint(scaledTransformed),
        lineStart: projectPoint(scale3(dir, -rayReach)),
        lineEnd: projectPoint(scale3(dir, rayReach)),
        isReversed: lambda < 0,
        collapsesToOrigin: lambda === 0,
      })
    })
  })

  return {
    dimension: 3,
    scene3D,
    eigenItems,
    complexInvariantPlane,
    complexEigenEntries,
    hasComplexEigenvalues: decomposition.hasComplexEigenvalues,
    isFullSpaceEigenspace:
      !decomposition.hasComplexEigenvalues &&
      decomposition.eigenspaces.length === 1 &&
      decomposition.eigenspaces[0].geometricMultiplicity === 3,
  }
}

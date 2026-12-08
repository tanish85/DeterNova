/**
 * Pure 3D geometry, projection, lighting, and adaptive coordinate grid engine
 * for 3×3 linear transformations. Zero React or DOM dependencies.
 */

export const DEFAULT_CAMERA_3D = {
  yawDeg: 38,
  pitchDeg: 24,
  zoom: 1,
}

export const ZOOM_BOUNDS = {
  min: 0.45,
  max: 2.8,
  step: 0.2,
}

export const CAMERA_PRESETS = [
  { id: 'isometric', label: 'Isometric', yawDeg: 38, pitchDeg: 24 },
  { id: 'front', label: 'Front', yawDeg: 0, pitchDeg: 0 },
  { id: 'top', label: 'Top', yawDeg: 0, pitchDeg: 85 },
  { id: 'side', label: 'Side', yawDeg: 90, pitchDeg: 0 },
]

export const UNIT_CUBE_VERTICES = [
  [0, 0, 0], // 0: Origin
  [1, 0, 0], // 1: e1
  [0, 1, 0], // 2: e2
  [0, 0, 1], // 3: e3
  [1, 1, 0], // 4: e1 + e2
  [1, 0, 1], // 5: e1 + e3
  [0, 1, 1], // 6: e2 + e3
  [1, 1, 1], // 7: e1 + e2 + e3
]

// 6 faces in consistent cyclic winding order (outward normals for A = I)
export const CUBE_FACES = [
  { id: 'z0', indices: [0, 2, 4, 1], shadeIndex: 0 },
  { id: 'z1', indices: [3, 5, 7, 6], shadeIndex: 1 },
  { id: 'y0', indices: [0, 1, 5, 3], shadeIndex: 2 },
  { id: 'y1', indices: [2, 6, 7, 4], shadeIndex: 3 },
  { id: 'x0', indices: [0, 3, 6, 2], shadeIndex: 4 },
  { id: 'x1', indices: [1, 4, 7, 5], shadeIndex: 5 },
]

export const CUBE_EDGES = [
  [0, 1],
  [2, 4],
  [3, 5],
  [6, 7],
  [0, 2],
  [1, 4],
  [3, 6],
  [5, 7],
  [0, 3],
  [1, 5],
  [2, 6],
  [4, 7],
]

export function clampCamera(camera) {
  const rawYaw = Number(camera.yawDeg ?? DEFAULT_CAMERA_3D.yawDeg)
  const yawDeg = ((((rawYaw + 180) % 360) + 360) % 360) - 180
  const pitchDeg = Math.max(
    -85,
    Math.min(85, Number(camera.pitchDeg ?? DEFAULT_CAMERA_3D.pitchDeg))
  )
  const zoom = Math.max(
    ZOOM_BOUNDS.min,
    Math.min(ZOOM_BOUNDS.max, Number(camera.zoom ?? DEFAULT_CAMERA_3D.zoom))
  )
  return { yawDeg, pitchDeg, zoom }
}

/**
 * Multiplies a 3×3 matrix A by a 3D column vector v without mutating inputs.
 */
export function multiplyMatrix3x3Vector(matrix, v) {
  return [
    matrix[0][0] * v[0] + matrix[0][1] * v[1] + matrix[0][2] * v[2],
    matrix[1][0] * v[0] + matrix[1][1] * v[1] + matrix[1][2] * v[2],
    matrix[2][0] * v[0] + matrix[2][1] * v[1] + matrix[2][2] * v[2],
  ]
}

/**
 * Computes normalized display scale if extreme coordinates (>1e4 or <1e-3)
 * would make raw SVG coordinates unusable, while preserving raw vectors.
 */
export function normalizeVectorsForDisplay(vectors) {
  let maxAbs = 0
  let hasNonFinite = false

  for (const vec of vectors) {
    for (const coord of vec) {
      if (typeof coord !== 'number' || !Number.isFinite(coord)) {
        hasNonFinite = true
        continue
      }
      const a = Math.abs(coord)
      if (a > maxAbs) maxAbs = a
    }
  }

  if (hasNonFinite) {
    return {
      displayMatrix: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      scaleFactor: 1,
      isNormalized: true,
      maxAbs: Infinity,
    }
  }

  const extreme = maxAbs > 1e4 || (maxAbs > 0 && maxAbs < 1e-3)
  if (!extreme || maxAbs === 0) {
    return {
      scaleFactor: 1,
      isNormalized: false,
      maxAbs,
    }
  }

  return {
    scaleFactor: 2 / maxAbs,
    isNormalized: true,
    maxAbs,
  }
}

/**
 * Transforms the 8 unit-cube vertices using v' = A v.
 * Applies display-only scaling when coordinates exceed safe visual bounds.
 */
export function buildTransformedParallelepiped(matrix) {
  const rawBasis = [
    [matrix[0][0], matrix[1][0], matrix[2][0]],
    [matrix[0][1], matrix[1][1], matrix[2][1]],
    [matrix[0][2], matrix[1][2], matrix[2][2]],
  ]

  const normInfo = normalizeVectorsForDisplay(rawBasis)
  const factor = normInfo.scaleFactor

  const scaledMatrix = normInfo.displayMatrix
    ? normInfo.displayMatrix
    : matrix.map((row) => row.map((val) => val * factor))

  const vertices = UNIT_CUBE_VERTICES.map((unitV) =>
    multiplyMatrix3x3Vector(scaledMatrix, unitV)
  )

  const basisVectors = [vertices[1], vertices[2], vertices[3]]

  // Geometric centroid of the transformed parallelepiped
  const center = [
    (vertices[0][0] + vertices[7][0]) * 0.5,
    (vertices[0][1] + vertices[7][1]) * 0.5,
    (vertices[0][2] + vertices[7][2]) * 0.5,
  ]

  return {
    vertices,
    basisVectors,
    rawBasis,
    center,
    isNormalized: normInfo.isNormalized,
    scaleFactor: factor,
  }
}

export function computeNiceTickStep(extent) {
  if (!Number.isFinite(extent) || extent <= 0) return 1
  const rough = extent / 3.5
  const mag = 10 ** Math.floor(Math.log10(rough))
  const residual = rough / mag
  if (residual <= 1.2) return mag
  if (residual <= 2.5) return 2 * mag
  if (residual <= 5.5) return 5 * mag
  return 10 * mag
}

export function formatTickLabel(value) {
  if (Math.abs(value) < 1e-12) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e4 || abs < 1e-2) {
    return value.toExponential(1).replace(/\.0e/, 'e')
  }
  return String(Number(value.toPrecision(4)))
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

function length3(a) {
  return Math.hypot(a[0], a[1], a[2])
}

/**
 * Projects a complete 3D mathematical scene (grid, axes, unit cube, filled
 * parallelepiped faces with normals/lighting, edges, basis vectors, ticks, labels)
 * into 2D viewport coordinates.
 */
export function projectScene3D(matrix, cameraInput, viewport = { width: 540, height: 420 }) {
  const camera = clampCamera(cameraInput)
  const { vertices, basisVectors, rawBasis, center, isNormalized } =
    buildTransformedParallelepiped(matrix)

  const yaw = (camera.yawDeg * Math.PI) / 180
  const pitch = (camera.pitchDeg * Math.PI) / 180
  const cosY = Math.cos(yaw)
  const sinY = Math.sin(yaw)
  const cosP = Math.cos(pitch)
  const sinP = Math.sin(pitch)

  const toCameraSpace = ([x, y, z]) => {
    const rx = x * cosY - y * sinY
    const ry = x * sinY + y * cosY
    return {
      cx: rx,
      cy: z * cosP - ry * sinP,
      cz: ry * cosP + z * sinP, // +cz is closer to viewer
    }
  }

  // Determine scene extent from transformed solid + unit cube
  let maxCoord = 1.6
  for (const v of [...vertices, ...UNIT_CUBE_VERTICES]) {
    maxCoord = Math.max(
      maxCoord,
      Math.abs(v[0]),
      Math.abs(v[1]),
      Math.abs(v[2])
    )
  }

  const tickStep = computeNiceTickStep(maxCoord * 1.15)
  const gridLimit = Math.max(
    tickStep * 2,
    Math.ceil((maxCoord * 1.15) / tickStep) * tickStep
  )
  const axisExtent = gridLimit + tickStep * 0.45

  const fovDistance = Math.max(8, axisExtent * 5.2)
  const baseSpan = Math.max(2.2, axisExtent * 1.05)
  const width = viewport.width
  const height = viewport.height
  const originX = width * 0.5
  const originY = height * 0.52
  const pxScale = (Math.min(width, height) / (2.25 * baseSpan)) * camera.zoom

  const projectPoint = (pt3) => {
    const { cx, cy, cz } = toCameraSpace(pt3)
    const denom = Math.max(0.32 * fovDistance, fovDistance - cz)
    const persp = fovDistance / denom
    return {
      sx: originX + cx * persp * pxScale,
      sy: originY - cy * persp * pxScale,
      depth: cz,
      cam: [cx, cy, cz],
    }
  }

  const pVerts = vertices.map(projectPoint)
  const pUnit = UNIT_CUBE_VERTICES.map(projectPoint)
  const origin = pVerts[0]

  // Build 6 filled parallelepiped faces with outward normals, lighting & depth sort
  const lightDir = [-0.36, 0.54, 0.76]
  const lightLen = length3(lightDir)
  const normLight = lightDir.map((c) => c / lightLen)

  const faces = CUBE_FACES.map((face) => {
    const pts3 = face.indices.map((idx) => vertices[idx])
    const pts2 = face.indices.map((idx) => pVerts[idx])

    const e1 = sub3(pts3[1], pts3[0])
    const e2 = sub3(pts3[2], pts3[0])
    let normal3 = cross3(e1, e2)
    const normalLen = length3(normal3)

    // Ensure outward normal regardless of det(A) sign
    const faceCenter3 = [
      (pts3[0][0] + pts3[1][0] + pts3[2][0] + pts3[3][0]) * 0.25,
      (pts3[0][1] + pts3[1][1] + pts3[2][1] + pts3[3][1]) * 0.25,
      (pts3[0][2] + pts3[1][2] + pts3[2][2] + pts3[3][2]) * 0.25,
    ]
    if (dot3(normal3, sub3(faceCenter3, center)) < 0) {
      normal3 = [-normal3[0], -normal3[1], -normal3[2]]
    }

    // Check 2D projected area so zero-area collapsed faces don't produce invalid fills
    const area2D =
      0.5 *
      Math.abs(
        (pts2[0].sx * pts2[1].sy - pts2[1].sx * pts2[0].sy) +
          (pts2[1].sx * pts2[2].sy - pts2[2].sx * pts2[1].sy) +
          (pts2[2].sx * pts2[3].sy - pts2[3].sx * pts2[2].sy) +
          (pts2[3].sx * pts2[0].sy - pts2[0].sx * pts2[3].sy)
      )

    const camNormal = toCameraSpace(normal3)
    const camNormVec = [camNormal.cx, camNormal.cy, camNormal.cz]
    const camNormLen = length3(camNormVec)
    const unitCamNormal =
      camNormLen > 1e-12 ? camNormVec.map((c) => c / camNormLen) : [0, 0, 1]

    const isFrontFacing = unitCamNormal[2] >= 0
    const facingNormal = isFrontFacing
      ? unitCamNormal
      : unitCamNormal.map((c) => -c)
    const lightIntensity = Math.max(
      0.2,
      Math.min(1, 0.42 + 0.58 * Math.max(0, dot3(facingNormal, normLight)))
    )

    const avgDepth =
      pts2.reduce((sum, pt) => sum + pt.depth, 0) / pts2.length

    return {
      id: face.id,
      shadeIndex: face.shadeIndex,
      indices: face.indices,
      pointsAttr: pts2.map((pt) => `${pt.sx.toFixed(2)},${pt.sy.toFixed(2)}`).join(' '),
      avgDepth,
      isFrontFacing,
      lightIntensity,
      isDegenerate: normalLen <= 1e-12 || area2D <= 0.5,
    }
  })

  // Painter's algorithm: draw farthest faces first (+depth is nearer viewer)
  faces.sort((a, b) => a.avgDepth - b.avgDepth)

  const transformedEdges = CUBE_EDGES.map(([i, j], idx) => {
    const a = pVerts[i]
    const b = pVerts[j]
    return {
      id: `t-edge-${idx}`,
      x1: a.sx,
      y1: a.sy,
      x2: b.sx,
      y2: b.sy,
      avgDepth: (a.depth + b.depth) * 0.5,
    }
  }).sort((a, b) => a.avgDepth - b.avgDepth)

  const unitEdges = CUBE_EDGES.map(([i, j], idx) => {
    const a = pUnit[i]
    const b = pUnit[j]
    return {
      id: `u-edge-${idx}`,
      x1: a.sx,
      y1: a.sy,
      x2: b.sx,
      y2: b.sy,
      avgDepth: (a.depth + b.depth) * 0.5,
    }
  }).sort((a, b) => a.avgDepth - b.avgDepth)

  // Subtle unit cube faces for clear 3D reference
  const unitFaces = CUBE_FACES.map((face) => {
    const pts2 = face.indices.map((idx) => pUnit[idx])
    const avgDepth =
      pts2.reduce((sum, pt) => sum + pt.depth, 0) / pts2.length
    return {
      id: `u-face-${face.id}`,
      pointsAttr: pts2.map((pt) => `${pt.sx.toFixed(2)},${pt.sy.toFixed(2)}`).join(' '),
      avgDepth,
    }
  }).sort((a, b) => a.avgDepth - b.avgDepth)

  // Coordinate grid on XY plane (z = 0), centered symmetrically on origin
  const gridLines = []
  const maxLinesPerSide = 5
  const rawSteps = Math.max(1, Math.round(gridLimit / tickStep))
  const lineStep =
    rawSteps > maxLinesPerSide
      ? tickStep * Math.ceil(rawSteps / maxLinesPerSide)
      : tickStep
  const stepsPerSide = Math.max(1, Math.round(gridLimit / lineStep))
  const actualGridLimit = stepsPerSide * lineStep

  for (let k = -stepsPerSide; k <= stepsPerSide; k += 1) {
    const snapped = k === 0 ? 0 : k * lineStep
    const xA = projectPoint([snapped, -actualGridLimit, 0])
    const xB = projectPoint([snapped, actualGridLimit, 0])
    gridLines.push({
      id: `gx-${k}`,
      x1: xA.sx,
      y1: xA.sy,
      x2: xB.sx,
      y2: xB.sy,
      isMajor: snapped === 0,
    })

    const yA = projectPoint([-actualGridLimit, snapped, 0])
    const yB = projectPoint([actualGridLimit, snapped, 0])
    gridLines.push({
      id: `gy-${k}`,
      x1: yA.sx,
      y1: yA.sy,
      x2: yB.sx,
      y2: yB.sy,
      isMajor: snapped === 0,
    })
  }

  // Positive & negative X, Y, Z axes + adaptive tick marks
  const axes = [
    {
      id: 'x',
      label: 'X',
      color: '#38bdf8',
      neg: projectPoint([-axisExtent * 0.72, 0, 0]),
      pos: projectPoint([axisExtent, 0, 0]),
      labelPos: projectPoint([axisExtent + tickStep * 0.35, 0, 0]),
      dirVec: [1, 0, 0],
    },
    {
      id: 'y',
      label: 'Y',
      color: '#fb923c',
      neg: projectPoint([0, -axisExtent * 0.72, 0]),
      pos: projectPoint([0, axisExtent, 0]),
      labelPos: projectPoint([0, axisExtent + tickStep * 0.35, 0]),
      dirVec: [0, 1, 0],
    },
    {
      id: 'z',
      label: 'Z',
      color: '#34d399',
      neg: projectPoint([0, 0, -axisExtent * 0.55]),
      pos: projectPoint([0, 0, axisExtent]),
      labelPos: projectPoint([0, 0, axisExtent + tickStep * 0.35]),
      dirVec: [0, 0, 1],
    },
  ]

  const ticks = []
  const tickValues = []
  for (let v = tickStep; v <= gridLimit + tickStep * 0.01; v += tickStep) {
    tickValues.push(v)
  }
  // Keep at most 3 positive ticks per axis to avoid label clutter
  const visibleTicks =
    tickValues.length > 3
      ? tickValues.filter((_, idx) => idx % Math.ceil(tickValues.length / 3) === 0)
      : tickValues

  const usedTickLabels = []
  for (const axis of axes) {
    for (const val of visibleTicks) {
      const pt = projectPoint([
        axis.dirVec[0] * val,
        axis.dirVec[1] * val,
        axis.dirVec[2] * val,
      ])
      const offsetPt = projectPoint([
        axis.dirVec[0] * val + (axis.id === 'z' ? tickStep * 0.12 : 0),
        axis.dirVec[1] * val + (axis.id === 'x' ? tickStep * 0.14 : 0),
        axis.dirVec[2] * val + (axis.id !== 'z' ? -tickStep * 0.12 : 0),
      ])

      const tooClose =
        Math.hypot(offsetPt.sx - origin.sx, offsetPt.sy - origin.sy) < 22 ||
        usedTickLabels.some(
          (prev) => Math.hypot(offsetPt.sx - prev.sx, offsetPt.sy - prev.sy) < 26
        )

      if (!tooClose) {
        usedTickLabels.push(offsetPt)
      }

      ticks.push({
        id: `tick-${axis.id}-${val}`,
        axisId: axis.id,
        x: pt.sx,
        y: pt.sy,
        labelX: offsetPt.sx,
        labelY: offsetPt.sy,
        label: formatTickLabel(val),
        showLabel: !tooClose,
      })
    }
  }

  // Basis vectors A e1, A e2, A e3
  const basisItems = [
    {
      id: 'e1',
      label: 'Aê₁',
      color: '#67e8f9',
      raw: rawBasis[0],
      vec3: basisVectors[0],
      tip: pVerts[1],
    },
    {
      id: 'e2',
      label: 'Aê₂',
      color: '#fbbf24',
      raw: rawBasis[1],
      vec3: basisVectors[1],
      tip: pVerts[2],
    },
    {
      id: 'e3',
      label: 'Aê₃',
      color: '#34d399',
      raw: rawBasis[2],
      vec3: basisVectors[2],
      tip: pVerts[3],
    },
  ].map((item) => ({
    ...item,
    isZero:
      item.vec3[0] === 0 && item.vec3[1] === 0 && item.vec3[2] === 0,
  }))

  // Smart collision-filtered vertex labels
  const vertexLabels = []
  const placedLabels = [{ sx: origin.sx, sy: origin.sy }]

  const candidateVertices = [
    { id: 'v1', label: 'Aê₁', pt: pVerts[1], color: '#67e8f9', active: !basisItems[0].isZero },
    { id: 'v2', label: 'Aê₂', pt: pVerts[2], color: '#fde68a', active: !basisItems[1].isZero },
    { id: 'v3', label: 'Aê₃', pt: pVerts[3], color: '#6ee7b7', active: !basisItems[2].isZero },
    {
      id: 'v7',
      label: 'P₇',
      pt: pVerts[7],
      color: '#eef4ff',
      active: length3(vertices[7]) > 1e-9,
    },
  ]

  for (const cand of candidateVertices) {
    if (!cand.active) continue
    let dy = -10
    const dx = 10
    const collides = placedLabels.some(
      (prev) => Math.hypot(cand.pt.sx + dx - prev.sx, cand.pt.sy + dy - prev.sy) < 28
    )
    if (collides) {
      dy = 16
    }
    placedLabels.push({ sx: cand.pt.sx + dx, sy: cand.pt.sy + dy })
    vertexLabels.push({
      id: cand.id,
      label: cand.label,
      x: cand.pt.sx + dx,
      y: cand.pt.sy + dy,
      color: cand.color,
    })
  }

  return {
    camera,
    origin,
    pVerts,
    pUnit,
    faces,
    transformedEdges,
    unitFaces,
    unitEdges,
    gridLines,
    axes,
    ticks,
    basisItems,
    vertexLabels,
    tickStep,
    axisExtent,
    projectPoint,
    isNormalized,
  }
}

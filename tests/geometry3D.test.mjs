import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  CAMERA_PRESETS,
  CUBE_EDGES,
  CUBE_FACES,
  DEFAULT_CAMERA_3D,
  UNIT_CUBE_VERTICES,
  ZOOM_BOUNDS,
  buildTransformedParallelepiped,
  clampCamera,
  computeNiceTickStep,
  projectScene3D,
} from '../src/visualization/geometry3D.js'

function assertAllProjectedFinite(scene) {
  for (const pt of scene.pVerts) {
    assert.ok(Number.isFinite(pt.sx) && Number.isFinite(pt.sy))
  }
  for (const edge of scene.transformedEdges) {
    assert.ok(
      Number.isFinite(edge.x1) &&
        Number.isFinite(edge.y1) &&
        Number.isFinite(edge.x2) &&
        Number.isFinite(edge.y2)
    )
  }
  for (const tick of scene.ticks) {
    assert.ok(
      Number.isFinite(tick.x) &&
        Number.isFinite(tick.y) &&
        Number.isFinite(tick.labelX) &&
        Number.isFinite(tick.labelY)
    )
  }
  for (const axis of scene.axes) {
    assert.ok(
      Number.isFinite(axis.pos.sx) &&
        Number.isFinite(axis.pos.sy) &&
        Number.isFinite(axis.neg.sx) &&
        Number.isFinite(axis.neg.sy)
    )
  }
}

describe('3D Geometry & Projection Engine (src/visualization/geometry3D.js)', () => {
  it('computes exact transformed vertices for Identity, Uniform, and Non-uniform Scaling', () => {
    const I = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]
    const idGeo = buildTransformedParallelepiped(I)
    assert.deepEqual(idGeo.vertices, UNIT_CUBE_VERTICES)
    assert.equal(idGeo.isNormalized, false)

    const uniform2 = [
      [2, 0, 0],
      [0, 2, 0],
      [0, 0, 2],
    ]
    const u2Geo = buildTransformedParallelepiped(uniform2)
    assert.deepEqual(u2Geo.vertices[7], [2, 2, 2])
    assert.deepEqual(u2Geo.basisVectors, [
      [2, 0, 0],
      [0, 2, 0],
      [0, 0, 2],
    ])

    const diag232 = [
      [2, 0, 0],
      [0, 3, 0],
      [0, 0, 2],
    ]
    const dGeo = buildTransformedParallelepiped(diag232)
    assert.deepEqual(dGeo.vertices[7], [2, 3, 2])
    assert.deepEqual(dGeo.center, [1, 1.5, 1])
  })

  it('maintains valid 6-face and 12-edge connectivity and depth ordering', () => {
    assert.equal(CUBE_FACES.length, 6)
    assert.equal(CUBE_EDGES.length, 12)
    for (const face of CUBE_FACES) {
      assert.equal(face.indices.length, 4)
      assert.equal(new Set(face.indices).size, 4)
    }

    const shear = [
      [1, 0.5, 0],
      [0, 2, 0.5],
      [0, 0, 1.5],
    ]
    const scene = projectScene3D(shear, DEFAULT_CAMERA_3D)
    assert.equal(scene.faces.length, 6)
    assert.equal(scene.faces.every((f) => !f.isDegenerate), true)

    // Sorted ascending by avgDepth (farthest first for Painter's algorithm)
    for (let i = 1; i < scene.faces.length; i += 1) {
      assert.ok(scene.faces[i].avgDepth >= scene.faces[i - 1].avgDepth)
    }
    // Both front-facing and back-facing faces exist on a closed non-singular cube
    assert.ok(scene.faces.some((f) => f.isFrontFacing))
    assert.ok(scene.faces.some((f) => !f.isFrontFacing))
    assertAllProjectedFinite(scene)
  })

  it('handles negative determinants, singular collapse, and degenerate zero matrices safely', () => {
    const reflection = [
      [-1, 0, 0],
      [0, 2, 0],
      [0, 0, 1.5],
    ]
    const refScene = projectScene3D(reflection, DEFAULT_CAMERA_3D)
    assert.equal(refScene.faces.every((f) => !f.isDegenerate), true)
    assertAllProjectedFinite(refScene)

    // Singular plane collapse diag(1, 1, 0): z0 and z1 are planar; 4 vertical faces collapse
    const planar = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ]
    const planarScene = projectScene3D(planar, DEFAULT_CAMERA_3D)
    const nonDegenerate = planarScene.faces.filter((f) => !f.isDegenerate)
    assert.equal(nonDegenerate.length, 2)
    assert.equal(planarScene.basisItems[2].isZero, true)
    assertAllProjectedFinite(planarScene)

    // Complete zero matrix collapse: all 6 faces degenerate, zero NaN coordinates
    const zero = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]
    const zeroScene = projectScene3D(zero, DEFAULT_CAMERA_3D)
    assert.equal(zeroScene.faces.every((f) => f.isDegenerate), true)
    assertAllProjectedFinite(zeroScene)
  })

  it('normalizes extreme coordinates safely without mutating canonical input', () => {
    const huge = [
      [1e200, 0, 0],
      [0, 1e200, 0],
      [0, 0, 1e-200],
    ]
    const snapshot = structuredClone(huge)
    const scene = projectScene3D(huge, DEFAULT_CAMERA_3D)
    assert.equal(scene.isNormalized, true)
    assertAllProjectedFinite(scene)
    assert.deepEqual(huge, snapshot)

    const tiny = [
      [1e-8, 0, 0],
      [0, 1e-8, 0],
      [0, 0, 1e-8],
    ]
    const tinyScene = projectScene3D(tiny, DEFAULT_CAMERA_3D)
    assert.equal(tinyScene.isNormalized, true)
    assertAllProjectedFinite(tinyScene)

    // Non-finite guard does not crash SVG coordinates
    const nonFinite = [
      [NaN, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]
    const nfScene = projectScene3D(nonFinite, DEFAULT_CAMERA_3D)
    assert.equal(nfScene.isNormalized, true)
    assertAllProjectedFinite(nfScene)
  })

  it('clamps camera yaw, pitch, zoom, presets, and adaptive tick steps cleanly', () => {
    const clamped = clampCamera({ yawDeg: -370, pitchDeg: 120, zoom: 10 })
    assert.equal(clamped.yawDeg, -10)
    assert.equal(clamped.pitchDeg, 85)
    assert.equal(clamped.zoom, ZOOM_BOUNDS.max)

    const zoomedOut = clampCamera({ yawDeg: 540, pitchDeg: -100, zoom: 0.01 })
    assert.equal(zoomedOut.yawDeg, -180)
    assert.equal(zoomedOut.pitchDeg, -85)
    assert.equal(zoomedOut.zoom, ZOOM_BOUNDS.min)

    for (const preset of CAMERA_PRESETS) {
      const s = projectScene3D(
        [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        { ...preset, zoom: 1 }
      )
      assertAllProjectedFinite(s)
    }

    assert.ok(computeNiceTickStep(2) <= 1)
    assert.ok(computeNiceTickStep(20) >= 5)
  })
})

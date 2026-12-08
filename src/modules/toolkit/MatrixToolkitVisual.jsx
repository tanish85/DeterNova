import { useEffect, useMemo, useRef, useState } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import {
  CAMERA_PRESETS,
  DEFAULT_CAMERA_3D,
  clampCamera,
  computeNiceTickStep,
  normalizeVectorsForDisplay,
  projectScene3D,
} from '../../visualization/geometry3D.js'
import './MatrixToolkit.css'

const VIEWPORT_2D = { width: 420, height: 320 }
const VIEWPORT_3D = { width: 460, height: 350 }

function build2DScene(mat, accentColor) {
  const c1 = [mat[0][0], mat[1][0]]
  const c2 = [mat[0][1], mat[1][1]]
  const sum = [c1[0] + c2[0], c1[1] + c2[1]]
  const norm = normalizeVectorsForDisplay([c1, c2])
  const s = norm.scaleFactor
  const dc1 = [c1[0] * s, c1[1] * s]
  const dc2 = [c2[0] * s, c2[1] * s]
  const dsum = [sum[0] * s, sum[1] * s]

  const maxC = Math.max(
    2.2,
    Math.abs(dc1[0]),
    Math.abs(dc1[1]),
    Math.abs(dc2[0]),
    Math.abs(dc2[1]),
    Math.abs(dsum[0]),
    Math.abs(dsum[1])
  )
  const step = computeNiceTickStep(maxC * 1.15)
  const bound = Math.max(step * 2, Math.ceil((maxC * 1.15) / step) * step)
  const span = Math.min(VIEWPORT_2D.width, VIEWPORT_2D.height) - 56
  const scale = span / (bound * 2)
  const ox = VIEWPORT_2D.width * 0.5
  const oy = VIEWPORT_2D.height * 0.5
  const toSvg = ([x, y]) => ({ sx: ox + x * scale, sy: oy - y * scale })

  const origin = toSvg([0, 0])
  const p1 = toSvg(dc1)
  const p2 = toSvg(dc2)
  const pSum = toSvg(dsum)
  const xNeg = toSvg([-bound, 0])
  const xPos = toSvg([bound, 0])
  const yNeg = toSvg([0, -bound])
  const yPos = toSvg([0, bound])

  return {
    origin,
    p1,
    p2,
    pSum,
    xNeg,
    xPos,
    yNeg,
    yPos,
    accentColor,
    isNormalized: norm.isNormalized,
  }
}

function Matrix2DCard({ matrix, title, badge, accentColor }) {
  const scene = useMemo(() => build2DScene(matrix, accentColor), [matrix, accentColor])

  return (
    <div className="dn-toolkit-vis-card">
      <div className="dn-toolkit-panel__header">
        <h4 className="dn-toolkit-panel__title">{title}</h4>
        <span className="dn-badge dn-badge--cyan">{badge}</span>
      </div>
      <svg
        viewBox={`0 0 ${VIEWPORT_2D.width} ${VIEWPORT_2D.height}`}
        className="dn-toolkit-vis-svg"
        role="img"
        aria-label={title}
      >
        <line x1={scene.xNeg.sx} y1={scene.xNeg.sy} x2={scene.xPos.sx} y2={scene.xPos.sy} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
        <line x1={scene.yNeg.sx} y1={scene.yNeg.sy} x2={scene.yPos.sx} y2={scene.yPos.sy} stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
        <polygon
          points={`${scene.origin.sx},${scene.origin.sy} ${scene.p1.sx},${scene.p1.sy} ${scene.pSum.sx},${scene.pSum.sy} ${scene.p2.sx},${scene.p2.sy}`}
          fill={accentColor}
          fillOpacity="0.16"
          stroke={accentColor}
          strokeWidth="1.6"
        />
        <line x1={scene.origin.sx} y1={scene.origin.sy} x2={scene.p1.sx} y2={scene.p1.sy} stroke="#22d3ee" strokeWidth="2.4" />
        <line x1={scene.origin.sx} y1={scene.origin.sy} x2={scene.p2.sx} y2={scene.p2.sy} stroke="#f59e0b" strokeWidth="2.4" />
        <circle cx={scene.origin.sx} cy={scene.origin.sy} r="4" fill="#f5f5f5" />
      </svg>
    </div>
  )
}

function Matrix3DCard({ matrix, title, badge, camera, onCameraChange }) {
  const svgRef = useRef(null)
  const dragRef = useRef({ active: false, x: 0, y: 0 })

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return undefined
    const handleWheel = (event) => {
      event.preventDefault()
      const factor = event.deltaY > 0 ? 0.92 : 1.09
      onCameraChange((prev) => clampCamera({ ...prev, zoom: prev.zoom * factor }))
    }
    svg.addEventListener('wheel', handleWheel, { passive: false })
    return () => svg.removeEventListener('wheel', handleWheel)
  }, [onCameraChange])

  const scene3D = useMemo(
    () => projectScene3D(matrix, camera, VIEWPORT_3D),
    [matrix, camera]
  )

  return (
    <div className="dn-toolkit-vis-card">
      <div className="dn-toolkit-panel__header">
        <h4 className="dn-toolkit-panel__title">{title}</h4>
        <span className="dn-badge dn-badge--cyan">{badge}</span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEWPORT_3D.width} ${VIEWPORT_3D.height}`}
        className="dn-toolkit-vis-svg dn-toolkit-vis-svg--3d"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId)
          dragRef.current = { active: true, x: e.clientX, y: e.clientY }
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return
          const dx = e.clientX - dragRef.current.x
          const dy = e.clientY - dragRef.current.y
          dragRef.current = { active: true, x: e.clientX, y: e.clientY }
          onCameraChange((prev) =>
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
        aria-label={title}
      >
        {scene3D.gridLines.map((gl) => (
          <line
            key={gl.id}
            x1={gl.x1}
            y1={gl.y1}
            x2={gl.x2}
            y2={gl.y2}
            stroke={gl.isMajor ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)'}
            strokeWidth={gl.isMajor ? 1.1 : 0.85}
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
        {scene3D.faces.map((face) =>
          face.isDegenerate ? null : (
            <polygon
              key={face.id}
              points={face.pointsAttr}
              fill={`rgba(34, 211, 238, ${(0.08 + face.lightIntensity * 0.18).toFixed(3)})`}
              stroke="rgba(34, 211, 238, 0.42)"
              strokeWidth="0.9"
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
            strokeWidth="1.25"
          />
        ))}
        <circle cx={scene3D.origin.sx} cy={scene3D.origin.sy} r="4" fill="#f5f5f5" />
      </svg>
    </div>
  )
}

/**
 * Comparative 2D/3D transformation preview for compatible 2×2 or 3×3 matrix results.
 * Displays clear scope guidance for scalar, rectangular, singular, or failed results.
 */
export function MatrixToolkitVisual({ matrixA, opResult, onSwitchToMath }) {
  const [camera, setCamera] = useState(DEFAULT_CAMERA_3D)

  const resMat = opResult?.resultMatrix
  const resRows = resMat?.length ?? 0
  const resCols = resMat?.[0]?.length ?? 0
  const aRows = matrixA.length
  const aCols = matrixA[0]?.length ?? 0

  const isRes2D = resRows === 2 && resCols === 2
  const isRes3D = resRows === 3 && resCols === 3
  const canCompare = opResult?.status === 'ok' && (isRes2D || isRes3D)

  if (!canCompare) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">COMPARATIVE PREVIEW SCOPE</span>
          <h2>Comparative Transformation Preview Requires a 2×2 or 3×3 Matrix Result</h2>
          <p>
            {opResult?.status !== 'ok'
              ? opResult?.explanation || 'Resolve the active operation error before previewing.'
              : opResult?.resultKind === 'scalar'
                ? 'This operation produces a scalar quantity rather than a spatial linear map.'
                : `The result matrix is ${resRows}×${resCols}, outside 2×2 / 3×3 spatial preview bounds.`}
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton variant="primary" size="sm" onClick={onSwitchToMath}>
              Return to Matrix Toolkit Calculations
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  const aMatches = aRows === resRows && aCols === resCols

  return (
    <div className="dn-toolkit">
      {isRes3D ? (
        <div className="dn-toolkit-toolbar">
          <div className="dn-toolkit-ops">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="dn-toolkit-btn"
                onClick={() =>
                  setCamera((prev) => clampCamera({ ...preset, zoom: prev.zoom }))
                }
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              className="dn-toolkit-btn"
              onClick={() => setCamera(DEFAULT_CAMERA_3D)}
            >
              Reset View
            </button>
          </div>
          <span className="dn-badge dn-badge--cyan">3D Comparative Preview</span>
        </div>
      ) : null}

      <div className="dn-toolkit-vis-grid">
        {aMatches ? (
          isRes2D ? (
            <Matrix2DCard
              matrix={matrixA}
              title="Canonical Input A"
              badge="2×2 Input"
              accentColor="#f59e0b"
            />
          ) : (
            <Matrix3DCard
              matrix={matrixA}
              title="Canonical Input A"
              badge="3×3 Input"
              camera={camera}
              onCameraChange={setCamera}
            />
          )
        ) : null}

        {isRes2D ? (
          <Matrix2DCard
            matrix={resMat}
            title="Toolkit Output Result"
            badge="2×2 Output"
            accentColor="#22d3ee"
          />
        ) : (
          <Matrix3DCard
            matrix={resMat}
            title="Toolkit Output Result"
            badge="3×3 Output"
            camera={camera}
            onCameraChange={setCamera}
          />
        )}
      </div>
    </div>
  )
}

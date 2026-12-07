import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CAMERA_PRESETS,
  DEFAULT_CAMERA_3D,
  ZOOM_BOUNDS,
  clampCamera,
  projectScene3D,
} from '../../visualization/geometry3D.js'

const POSITIVE_FACE_PALETTE = [
  [34, 211, 238], // cyan
  [56, 189, 248], // sky blue
  [59, 130, 246], // electric blue
  [99, 102, 241], // indigo
  [14, 165, 233], // deep cyan-blue
  [139, 92, 246], // blue-violet
]

const NEGATIVE_FACE_PALETTE = [
  [168, 85, 247], // violet
  [192, 132, 252], // bright violet
  [139, 92, 246], // indigo-violet
  [217, 70, 239], // magenta-violet
  [129, 140, 248], // periwinkle
  [244, 114, 182], // rose-violet
]

const COLLAPSED_FACE_RGB = [251, 113, 133]

function getFaceStyle(face, isNegative, isCollapsed) {
  if (isCollapsed) {
    const [r, g, b] = COLLAPSED_FACE_RGB
    const alpha = face.isFrontFacing ? 0.2 : 0.12
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  const palette = isNegative ? NEGATIVE_FACE_PALETTE : POSITIVE_FACE_PALETTE
  const [baseR, baseG, baseB] = palette[face.shadeIndex % palette.length]
  const shade = 0.62 + 0.38 * face.lightIntensity
  const r = Math.min(255, Math.round(baseR * shade))
  const g = Math.min(255, Math.round(baseG * shade))
  const b = Math.min(255, Math.round(baseB * shade))
  const alpha = face.isFrontFacing
    ? (0.24 + 0.16 * face.lightIntensity).toFixed(3)
    : (0.09 + 0.06 * face.lightIntensity).toFixed(3)

  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

const VIEWPORT_3D = { width: 560, height: 420 }

const LAYER_TOGGLES = [
  { key: 'showUnitCube', label: 'Unit Cube' },
  { key: 'showTransformedSolid', label: 'Transformed Solid' },
  { key: 'showBasisVectors', label: 'Basis Vectors' },
  { key: 'showGrid', label: 'Grid' },
  { key: 'showVertexLabels', label: 'Vertex Labels' },
  { key: 'showAxisLabels', label: 'Axis Labels' },
]

export function DeterminantsVisual3D({ matrix, detResult }) {
  const [camera, setCamera] = useState(DEFAULT_CAMERA_3D)
  const [isDragging, setIsDragging] = useState(false)
  const [layers, setLayers] = useState({
    showUnitCube: true,
    showTransformedSolid: true,
    showBasisVectors: true,
    showGrid: true,
    showVertexLabels: true,
    showAxisLabels: true,
  })

  const svgWrapRef = useRef(null)
  const dragRef = useRef(null)

  const scene = useMemo(
    () => projectScene3D(matrix, camera, VIEWPORT_3D),
    [matrix, camera]
  )

  useEffect(() => {
    const el = svgWrapRef.current
    if (!el) return undefined

    const handleWheel = (e) => {
      e.preventDefault()
      const delta = e.deltaY < 0 ? 0.12 : -0.12
      setCamera((prev) =>
        clampCamera({
          ...prev,
          zoom: Number((prev.zoom + delta).toFixed(2)),
        })
      )
    }

    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [])

  const handlePointerDown = (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: camera.yawDeg,
      startPitch: camera.pitchDeg,
    }
    setIsDragging(true)
  }

  const handlePointerMove = (e) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY
    setCamera((prev) =>
      clampCamera({
        ...prev,
        yawDeg: drag.startYaw - dx * 0.48,
        pitchDeg: drag.startPitch + dy * 0.42,
      })
    )
  }

  const endDrag = (e) => {
    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      dragRef.current = null
      setIsDragging(false)
    }
  }

  const applyPreset = (preset) => {
    setCamera((prev) =>
      clampCamera({
        ...prev,
        yawDeg: preset.yawDeg,
        pitchDeg: preset.pitchDeg,
      })
    )
  }

  const resetCamera = () => setCamera(DEFAULT_CAMERA_3D)

  const adjustZoom = (delta) => {
    setCamera((prev) =>
      clampCamera({
        ...prev,
        zoom: Number((prev.zoom + delta).toFixed(2)),
      })
    )
  }

  const toggleLayer = (key) => {
    setLayers((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const isNegative = (detResult.determinantSign ?? 0) < 0 && !detResult.isSingular
  const isCollapsed = detResult.isSingular === true

  const edgeStroke = isCollapsed
    ? '#fb7185'
    : isNegative
      ? '#c084fc'
      : '#38bdf8'

  const activePresetId =
    CAMERA_PRESETS.find(
      (p) =>
        Math.abs(p.yawDeg - camera.yawDeg) < 0.5 &&
        Math.abs(p.pitchDeg - camera.pitchDeg) < 0.5
    )?.id ?? null

  return (
    <div className="dn-det-visual__stage">
      {/* Top Camera & Preset Toolbar */}
      <div className="dn-v3d-toolbar">
        <div className="dn-v3d-presets" role="group" aria-label="Camera presets">
          {CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={[
                'dn-v3d-chip',
                activePresetId === preset.id ? 'is-active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => applyPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="dn-v3d-camera-actions">
          <div className="dn-v3d-zoom-group" role="group" aria-label="Zoom controls">
            <button
              type="button"
              className="dn-v3d-icon-btn"
              aria-label="Zoom out"
              disabled={camera.zoom <= ZOOM_BOUNDS.min}
              onClick={() => adjustZoom(-ZOOM_BOUNDS.step)}
            >
              −
            </button>
            <span className="dn-v3d-zoom-readout">
              {Math.round(camera.zoom * 100)}%
            </span>
            <button
              type="button"
              className="dn-v3d-icon-btn"
              aria-label="Zoom in"
              disabled={camera.zoom >= ZOOM_BOUNDS.max}
              onClick={() => adjustZoom(ZOOM_BOUNDS.step)}
            >
              +
            </button>
          </div>

          <button
            type="button"
            className="dn-v3d-chip"
            onClick={resetCamera}
            title="Reset camera angle and zoom"
          >
            Reset View
          </button>
        </div>
      </div>

      {/* Layer Toggles & Synchronized Yaw Slider */}
      <div className="dn-v3d-subbar">
        <div className="dn-v3d-toggles" role="group" aria-label="Scene layers">
          {LAYER_TOGGLES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={layers[item.key]}
              className={[
                'dn-v3d-toggle',
                layers[item.key] ? 'is-on' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => toggleLayer(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="dn-det-visual__orbit-control">
          <span>Yaw {Math.round(camera.yawDeg)}°</span>
          <input
            type="range"
            min="-180"
            max="180"
            value={Math.round(camera.yawDeg)}
            onChange={(e) =>
              setCamera((prev) =>
                clampCamera({ ...prev, yawDeg: Number(e.target.value) })
              )
            }
            aria-label="Rotate 3D camera yaw"
          />
        </label>
      </div>

      {scene.isNormalized && (
        <span className="dn-det-pill dn-det-pill--warning">
          Normalized Direction Preview (True scale exceeds viewport bounds)
        </span>
      )}

      {/* Interactive 3D SVG Canvas */}
      <div
        ref={svgWrapRef}
        className={[
          'dn-det-visual__svg-wrap',
          'dn-v3d-viewport',
          isDragging ? 'is-dragging' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <svg
          className="dn-det-visual__svg dn-v3d-svg"
          viewBox={`0 0 ${VIEWPORT_3D.width} ${VIEWPORT_3D.height}`}
          role="img"
          aria-label="Interactive 3D determinant visualization of unit cube and transformed parallelepiped"
        >
          <defs>
            {scene.axes.map((axis) => (
              <marker
                key={`axis-marker-${axis.id}`}
                id={`v3d-axis-${axis.id}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M1 1.5L9 5L1 8.5L3 5L1 1.5Z" fill={axis.color} />
              </marker>
            ))}

            {scene.basisItems.map((basis) => (
              <marker
                key={`basis-marker-${basis.id}`}
                id={`v3d-basis-${basis.id}`}
                viewBox="0 0 12 12"
                refX="9.5"
                refY="6"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M1 1.5L10.5 6L1 10.5L3.3 6L1 1.5Z" fill={basis.color} />
              </marker>
            ))}
          </defs>

          {/* 3D Coordinate Grid (z = 0 plane) */}
          {layers.showGrid && (
            <g>
              {scene.gridLines.map((line) => (
                <line
                  key={line.id}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={line.isMajor ? '#64748b' : '#475569'}
                  strokeOpacity={line.isMajor ? 0.28 : 0.16}
                  strokeWidth={line.isMajor ? 1.1 : 0.85}
                />
              ))}
            </g>
          )}

          {/* X, Y, Z Coordinate Axes */}
          <g>
            {scene.axes.map((axis) => (
              <g key={axis.id}>
                <line
                  x1={axis.neg.sx}
                  y1={axis.neg.sy}
                  x2={axis.pos.sx}
                  y2={axis.pos.sy}
                  stroke={axis.color}
                  strokeOpacity="0.62"
                  strokeWidth="1.35"
                  markerEnd={`url(#v3d-axis-${axis.id})`}
                />
                {layers.showAxisLabels && (
                  <text
                    x={axis.labelPos.sx}
                    y={axis.labelPos.sy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="12"
                    fontWeight="600"
                    fill={axis.color}
                  >
                    {axis.label}
                  </text>
                )}
              </g>
            ))}
          </g>

          {/* Adaptive Tick Marks & Numerical Labels */}
          {layers.showGrid && (
            <g fontFamily="JetBrains Mono, monospace" fontSize="9.5">
              {scene.ticks.map((tick) => (
                <g key={tick.id}>
                  <circle
                    cx={tick.x}
                    cy={tick.y}
                    r="1.6"
                    fill="#94a3b8"
                    fillOpacity="0.65"
                  />
                  {layers.showAxisLabels && tick.showLabel && (
                    <text
                      x={tick.labelX}
                      y={tick.labelY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill="#94a3b8"
                      fillOpacity="0.88"
                    >
                      {tick.label}
                    </text>
                  )}
                </g>
              ))}
            </g>
          )}

          {/* Original Unit Cube Reference */}
          {layers.showUnitCube && (
            <g>
              {scene.unitFaces.map((face) => (
                <polygon
                  key={face.id}
                  points={face.pointsAttr}
                  fill="rgba(148, 163, 184, 0.045)"
                  stroke="none"
                />
              ))}
              {scene.unitEdges.map((edge) => (
                <line
                  key={edge.id}
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke="#94a3b8"
                  strokeOpacity="0.46"
                  strokeWidth="1.15"
                  strokeDasharray="4 3.5"
                />
              ))}
            </g>
          )}

          {/* Transformed Parallelepiped: Depth-sorted Lit Faces + Bright Edges */}
          {layers.showTransformedSolid && (
            <g>
              {scene.faces.map((face) =>
                face.isDegenerate ? null : (
                  <polygon
                    key={face.id}
                    points={face.pointsAttr}
                    fill={getFaceStyle(face, isNegative, isCollapsed)}
                    stroke={edgeStroke}
                    strokeOpacity={face.isFrontFacing ? 0.55 : 0.22}
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                )
              )}

              {scene.transformedEdges.map((edge) => (
                <line
                  key={edge.id}
                  x1={edge.x1}
                  y1={edge.y1}
                  x2={edge.x2}
                  y2={edge.y2}
                  stroke={edgeStroke}
                  strokeOpacity={isCollapsed ? 0.92 : 0.85}
                  strokeWidth={isCollapsed ? 1.85 : 1.55}
                  strokeDasharray={isCollapsed ? '5 3' : undefined}
                  strokeLinecap="round"
                />
              ))}
            </g>
          )}

          {/* Transformed Basis Column Vectors */}
          {layers.showBasisVectors && (
            <g>
              {scene.basisItems.map((basis) =>
                basis.isZero ? null : (
                  <g key={basis.id}>
                    <line
                      x1={scene.origin.sx}
                      y1={scene.origin.sy}
                      x2={basis.tip.sx}
                      y2={basis.tip.sy}
                      stroke={basis.color}
                      strokeOpacity="0.28"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1={scene.origin.sx}
                      y1={scene.origin.sy}
                      x2={basis.tip.sx}
                      y2={basis.tip.sy}
                      stroke={basis.color}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      markerEnd={`url(#v3d-basis-${basis.id})`}
                    />
                  </g>
                )
              )}
            </g>
          )}

          {/* Origin Marker & Vertex Labels */}
          <circle
            cx={scene.origin.sx}
            cy={scene.origin.sy}
            r="4.2"
            fill="#eef4ff"
            stroke="#22d3ee"
            strokeWidth="1.6"
          />

          {layers.showVertexLabels && (
            <g fontFamily="JetBrains Mono, monospace" fontSize="11">
              <g transform={`translate(${scene.origin.sx - 15}, ${scene.origin.sy + 14})`}>
                <rect
                  x="-7"
                  y="-9"
                  width="14"
                  height="16"
                  rx="4"
                  fill="#040816"
                  fillOpacity="0.82"
                />
                <text x="0" y="3" textAnchor="middle" fill="#cbd5e1">
                  O
                </text>
              </g>

              {scene.vertexLabels.map((lbl) => (
                <g key={lbl.id} transform={`translate(${lbl.x}, ${lbl.y})`}>
                  <rect
                    x="-15"
                    y="-10"
                    width="30"
                    height="17"
                    rx="4"
                    fill="#040816"
                    fillOpacity="0.85"
                    stroke={lbl.color}
                    strokeOpacity="0.35"
                    strokeWidth="0.8"
                  />
                  <text
                    x="0"
                    y="2.5"
                    textAnchor="middle"
                    fill={lbl.color}
                    fontWeight="600"
                  >
                    {lbl.label}
                  </text>
                </g>
              ))}
            </g>
          )}
        </svg>

        <span className="dn-v3d-hint">
          Drag to orbit · Scroll to zoom
        </span>
      </div>

      {/* Clear Legend */}
      <div className="dn-det-visual__legend">
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: '#94a3b8', opacity: 0.65 }}
          />
          Original Unit Cube (V = 1)
        </span>
        <span className="dn-det-visual__legend-item">
          <span
            className="dn-det-visual__swatch"
            style={{ background: edgeStroke }}
          />
          Transformed Parallelepiped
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

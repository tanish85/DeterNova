import { useMemo, useState } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { MatrixBracketView } from '../../components/common/MatrixBracketView.jsx'
import {
  TOOLKIT_OPERATIONS,
  runToolkitOperation,
} from '../../math/matrixToolkit.js'
import {
  clampDimension,
  formatNumberForDraft,
  parseMatrixInput,
} from '../../math/matrixUtils.js'
import { formatMathNumber } from '../../math/numberFormat.js'
import { MAX_DIMENSION, MIN_DIMENSION } from '../../state/studioConfig.js'
import { useStudio } from '../../state/useStudio.js'
import { MatrixToolkitVisual } from './MatrixToolkitVisual.jsx'
import './MatrixToolkit.css'

function formatMatrixDisplay(mat) {
  return mat.map((row) => row.map((v) => formatMathNumber(v, 5)))
}

function createSecondaryDraft(rows, cols, mode = 'identity') {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (__, c) => {
      if (mode === 'zero') return '0'
      if (mode === 'sample') return String(((r + c) % 4) + 1)
      return r === c ? '1' : '0'
    })
  )
}

function resizeSecondaryDraft(draft, nextRows, nextCols) {
  return Array.from({ length: nextRows }, (_, r) =>
    Array.from({ length: nextCols }, (__, c) => draft[r]?.[c] ?? (r === c ? '1' : '0'))
  )
}

function parseDraftGrid(draft) {
  const rows = draft.length
  const cols = draft[0]?.length ?? 0
  const numeric = Array.from({ length: rows }, () => Array(cols).fill(0))
  const errors = Array.from({ length: rows }, () => Array(cols).fill(null))
  let isValid = true

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const parsed = parseMatrixInput(draft[r][c])
      if (parsed.isValid) {
        numeric[r][c] = parsed.value
      } else {
        errors[r][c] = parsed.error
        isValid = false
      }
    }
  }

  return { numeric, errors, isValid }
}

function getReliabilityMeta(opResult) {
  if (!opResult) {
    return { cls: 'dn-toolkit-note', badge: 'dn-badge--amber', label: 'Ready' }
  }
  if (opResult.status === 'numerical-failure') {
    return { cls: 'dn-toolkit-note--failure', badge: 'dn-badge--negative', label: 'Numerical Failure' }
  }
  if (opResult.status === 'singular' || opResult.status === 'dimension-mismatch' || opResult.status === 'unsupported-shape' || opResult.status === 'invalid') {
    return { cls: 'dn-toolkit-note--failure', badge: 'dn-badge--negative', label: opResult.status.replace('-', ' ') }
  }
  if (opResult.reliabilityStatus === 'uncertain') {
    return { cls: 'dn-toolkit-note--uncertain', badge: 'dn-badge--warning', label: 'Numerically Uncertain' }
  }
  return { cls: 'dn-toolkit-note--reliable', badge: 'dn-badge--positive', label: 'Numerically Reliable' }
}

export function MatrixToolkitModule() {
  const {
    state,
    computableMatrix,
    isMatrixValid,
    invalidCells,
    setMatrix,
    setMode,
  } = useStudio()

  const [operationId, setOperationId] = useState('transpose')
  const [scalarDraft, setScalarDraft] = useState('2')
  const [secondaryDraft, setSecondaryDraft] = useState(() =>
    createSecondaryDraft(state.dimensions.rows, state.dimensions.cols, 'identity')
  )
  const [appliedRecord, setAppliedRecord] = useState(null)

  const activeOp =
    TOOLKIT_OPERATIONS.find((op) => op.id === operationId) ||
    TOOLKIT_OPERATIONS[0]

  const parsedScalar = useMemo(() => parseMatrixInput(scalarDraft), [scalarDraft])
  const parsedB = useMemo(() => parseDraftGrid(secondaryDraft), [secondaryDraft])

  const currentCanonicalSignature = useMemo(
    () => (computableMatrix ? JSON.stringify(computableMatrix) : null),
    [computableMatrix]
  )
  const currentSecondarySignature = useMemo(
    () => (activeOp.arity === 'binary' ? JSON.stringify(secondaryDraft) : ''),
    [activeOp.arity, secondaryDraft]
  )
  const currentScalarSignature =
    activeOp.arity === 'scalar' ? scalarDraft : ''

  const isAppliedToCanonical = Boolean(
    appliedRecord &&
      currentCanonicalSignature !== null &&
      appliedRecord.appliedCanonicalSignature === currentCanonicalSignature &&
      appliedRecord.operationId === activeOp.id &&
      appliedRecord.scalarDraft === currentScalarSignature &&
      appliedRecord.secondarySignature === currentSecondarySignature
  )

  const opResult = useMemo(() => {
    if (!computableMatrix) return null

    if (activeOp.arity === 'scalar') {
      if (!parsedScalar.isValid) {
        return {
          operation: activeOp.id,
          status: 'invalid',
          resultKind: 'none',
          resultMatrix: null,
          explanation: `Invalid scalar input: ${parsedScalar.error}`,
          steps: [],
          reliabilityStatus: 'uncertain',
          reliabilityNotes: [parsedScalar.error],
          canApplyToCanonical: false,
        }
      }
      return runToolkitOperation(activeOp.id, computableMatrix, {
        scalar: parsedScalar.value,
      })
    }

    if (activeOp.arity === 'binary') {
      if (!parsedB.isValid) {
        return {
          operation: activeOp.id,
          status: 'invalid',
          resultKind: 'none',
          resultMatrix: null,
          explanation: 'Secondary Matrix B contains empty or invalid entries.',
          steps: [],
          reliabilityStatus: 'uncertain',
          reliabilityNotes: ['Resolve highlighted cells in Matrix B before evaluating.'],
          canApplyToCanonical: false,
        }
      }
      return runToolkitOperation(activeOp.id, computableMatrix, {
        matrixB: parsedB.numeric,
      })
    }

    return runToolkitOperation(activeOp.id, computableMatrix)
  }, [computableMatrix, activeOp, parsedScalar, parsedB])

  if (!isMatrixValid || !computableMatrix || !opResult) {
    return (
      <div className="dn-toolkit-note dn-toolkit-note--failure" role="alert">
        <span>
          <strong>Matrix Toolkit Paused:</strong> {invalidCells.length} cell
          {invalidCells.length === 1 ? '' : 's'} in canonical Matrix A contain
          incomplete or invalid input. Resolve highlighted cells above so toolkit
          calculations never run on stale values.
        </span>
      </div>
    )
  }

  if (state.mode === 'visualize') {
    return (
      <MatrixToolkitVisual
        matrixA={computableMatrix}
        opResult={opResult}
        onSwitchToMath={() => setMode('math')}
      />
    )
  }

  const bRows = secondaryDraft.length
  const bCols = secondaryDraft[0]?.length ?? 0
  const aRows = computableMatrix.length
  const aCols = computableMatrix[0]?.length ?? 0

  const handleResizeB = (nextR, nextC) => {
    const safeR = clampDimension(nextR, MIN_DIMENSION, MAX_DIMENSION)
    const safeC = clampDimension(nextC, MIN_DIMENSION, MAX_DIMENSION)
    setSecondaryDraft((prev) => resizeSecondaryDraft(prev, safeR, safeC))
  }

  const handleMatchCompatibility = () => {
    if (activeOp.id === 'multiply') {
      handleResizeB(aCols, bCols)
    } else {
      handleResizeB(aRows, aCols)
    }
  }

  const handleApplyResult = () => {
    if (!opResult.canApplyToCanonical || !opResult.resultMatrix) return
    const resultSignature = JSON.stringify(opResult.resultMatrix)
    setMatrix(opResult.resultMatrix)
    setAppliedRecord({
      appliedCanonicalSignature: resultSignature,
      operationId: activeOp.id,
      scalarDraft: currentScalarSignature,
      secondarySignature: currentSecondarySignature,
    })
  }

  const reliability = getReliabilityMeta(opResult)

  return (
    <div className="dn-toolkit">
      {/* Operation Picker Bar */}
      <section className="dn-toolkit-hero" aria-label="Matrix Toolkit Operation Selector">
        <div className="dn-toolkit-panel__header">
          <h3 className="dn-toolkit-panel__title">Matrix Operations Lab</h3>
          <span className="dn-badge dn-badge--cyan">
            A is {aRows}×{aCols}
          </span>
        </div>

        <div className="dn-toolkit-ops" role="tablist" aria-label="Matrix toolkit operations">
          {TOOLKIT_OPERATIONS.map((op) => (
            <button
              key={op.id}
              type="button"
              role="tab"
              aria-selected={operationId === op.id}
              className={`dn-toolkit-op-btn${operationId === op.id ? ' is-active' : ''}`}
              onClick={() => setOperationId(op.id)}
            >
              {op.label}
            </button>
          ))}
        </div>
      </section>

      <div className="dn-toolkit-grid">
        {/* LEFT COLUMN: Operand A + Secondary Operand B / Scalar k */}
        <section className="dn-toolkit-panel" aria-label="Operation Operands">
          <div className="dn-toolkit-panel__header">
            <h3 className="dn-toolkit-panel__title">Canonical Operand A</h3>
            <span className="dn-badge dn-badge--amber">
              {aRows}×{aCols}
            </span>
          </div>

          <div className="dn-toolkit-matrix-box">
            <MatrixBracketView
              matrix={formatMatrixDisplay(computableMatrix)}
              label="A ="
              compact
            />
          </div>

          {activeOp.arity === 'scalar' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div className="dn-toolkit-panel__header">
                <h4 className="dn-toolkit-panel__title">Scalar Multiplier k</h4>
                {!parsedScalar.isValid ? (
                  <span className="dn-badge dn-badge--negative">
                    {parsedScalar.error}
                  </span>
                ) : null}
              </div>
              <div className="dn-toolkit-scalar-row">
                <input
                  type="text"
                  aria-label="Scalar multiplier k"
                  className={`dn-toolkit-scalar-input${!parsedScalar.isValid ? ' is-invalid' : ''}`}
                  value={scalarDraft}
                  onChange={(e) => setScalarDraft(e.target.value)}
                />
                {[-2, -1, 0, 0.5, 2, 3].map((presetVal) => (
                  <button
                    key={presetVal}
                    type="button"
                    className="dn-toolkit-btn"
                    onClick={() => setScalarDraft(formatNumberForDraft(presetVal))}
                  >
                    k = {presetVal}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {activeOp.arity === 'binary' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div className="dn-toolkit-panel__header">
                <h4 className="dn-toolkit-panel__title">Secondary Matrix B</h4>
                <span className="dn-badge dn-badge--cyan">
                  {bRows}×{bCols}
                </span>
              </div>

              <div className="dn-toolkit-toolbar">
                <div className="dn-toolkit-ops">
                  <button
                    type="button"
                    className="dn-toolkit-btn"
                    disabled={bRows <= MIN_DIMENSION}
                    onClick={() => handleResizeB(bRows - 1, bCols)}
                  >
                    R−
                  </button>
                  <button
                    type="button"
                    className="dn-toolkit-btn"
                    disabled={bRows >= MAX_DIMENSION}
                    onClick={() => handleResizeB(bRows + 1, bCols)}
                  >
                    R+
                  </button>
                  <button
                    type="button"
                    className="dn-toolkit-btn"
                    disabled={bCols <= MIN_DIMENSION}
                    onClick={() => handleResizeB(bRows, bCols - 1)}
                  >
                    C−
                  </button>
                  <button
                    type="button"
                    className="dn-toolkit-btn"
                    disabled={bCols >= MAX_DIMENSION}
                    onClick={() => handleResizeB(bRows, bCols + 1)}
                  >
                    C+
                  </button>
                </div>

                <div className="dn-toolkit-ops">
                  <button
                    type="button"
                    className="dn-toolkit-btn"
                    onClick={handleMatchCompatibility}
                  >
                    {activeOp.id === 'multiply' ? 'Match Inner Dim' : 'Match A Size'}
                  </button>
                  <button
                    type="button"
                    className="dn-toolkit-btn"
                    onClick={() =>
                      setSecondaryDraft(createSecondaryDraft(bRows, bCols, 'identity'))
                    }
                  >
                    I
                  </button>
                  <button
                    type="button"
                    className="dn-toolkit-btn"
                    onClick={() =>
                      setSecondaryDraft(createSecondaryDraft(bRows, bCols, 'sample'))
                    }
                  >
                    Sample
                  </button>
                </div>
              </div>

              <div className="dn-toolkit-b-grid-wrap">
                <div
                  className="dn-toolkit-b-grid"
                  style={{ gridTemplateColumns: `repeat(${bCols}, minmax(0, auto))` }}
                >
                  {secondaryDraft.map((row, r) =>
                    row.map((val, c) => (
                      <input
                        key={`b-${r}-${c}`}
                        type="text"
                        aria-label={`Matrix B row ${r + 1} column ${c + 1}`}
                        className={`dn-toolkit-b-input${parsedB.errors[r]?.[c] ? ' is-invalid' : ''}`}
                        value={val}
                        onChange={(e) => {
                          const raw = e.target.value
                          setSecondaryDraft((prev) =>
                            prev.map((rowArr, rIdx) =>
                              rIdx === r
                                ? rowArr.map((cell, cIdx) => (cIdx === c ? raw : cell))
                                : rowArr
                            )
                          )
                        }}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* RIGHT COLUMN: Computed Result, Derivation & Reliability */}
        <section className="dn-toolkit-panel" aria-label="Toolkit Computation Output">
          <div className="dn-toolkit-panel__header">
            <h3 className="dn-toolkit-panel__title">{activeOp.label} Output</h3>
            <span className={`dn-badge ${reliability.badge}`}>
              {opResult.status === 'ok' && opResult.outputDimensions && opResult.resultKind !== 'scalar'
                ? `${opResult.outputDimensions.rows}×${opResult.outputDimensions.cols} Result`
                : reliability.label}
            </span>
          </div>

          {opResult.status !== 'ok' ? (
            <div className={`dn-toolkit-note ${reliability.cls}`} role="alert">
              {opResult.explanation}
            </div>
          ) : (
            <>
              <div className="dn-toolkit-formula">{opResult.formula}</div>
              <p className="dn-toolkit-panel__sub">{opResult.explanation}</p>

              {opResult.resultKind === 'scalar' ? (
                <div className="dn-toolkit-scalar-result">
                  {formatMathNumber(opResult.scalarValue, 10)}
                </div>
              ) : null}

              {opResult.resultMatrix ? (
                <div className="dn-toolkit-matrix-box">
                  <MatrixBracketView
                    matrix={formatMatrixDisplay(opResult.resultMatrix)}
                    label={opResult.resultLabel || 'Result ='}
                    compact
                  />
                </div>
              ) : null}

              {opResult.secondaryMatrix ? (
                <div className="dn-toolkit-matrix-box">
                  <MatrixBracketView
                    matrix={formatMatrixDisplay(opResult.secondaryMatrix)}
                    label={opResult.secondaryLabel || 'Auxiliary ='}
                    compact
                  />
                </div>
              ) : null}

              {opResult.canApplyToCanonical && opResult.resultMatrix ? (
                <div className="dn-toolkit-toolbar">
                  <GlowingButton
                    variant="primary"
                    size="sm"
                    onClick={handleApplyResult}
                  >
                    Use Result as Current Matrix A
                  </GlowingButton>
                  {isAppliedToCanonical ? (
                    <span className="dn-badge dn-badge--positive">
                      Applied to Matrix A
                    </span>
                  ) : null}
                </div>
              ) : null}

              {(opResult.steps ?? []).length > 0 ? (
                <div className="dn-toolkit-steps">
                  {(opResult.steps ?? []).map((step) => (
                    <div key={step.label} className="dn-toolkit-step-row">
                      <strong>{step.label}</strong>
                      <span>{step.detail}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className={`dn-toolkit-note ${reliability.cls}`}>
                <div className="dn-toolkit-panel__header" style={{ marginBottom: '0.3rem' }}>
                  <strong>Numerical Diagnostics</strong>
                  <span className={`dn-badge ${reliability.badge}`}>
                    {reliability.label}
                  </span>
                </div>
                {(opResult.reliabilityNotes ?? []).map((note) => (
                  <p key={note} style={{ margin: '0.2rem 0' }}>
                    {note}
                  </p>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}

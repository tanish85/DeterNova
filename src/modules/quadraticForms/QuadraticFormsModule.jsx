import { useMemo } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { computeQuadraticForm } from '../../math/quadraticForms.js'
import { useStudio } from '../../state/useStudio.js'
import { QuadraticFormsMath } from './QuadraticFormsMath.jsx'
import { QuadraticFormsVisual } from './QuadraticFormsVisual.jsx'
import './QuadraticFormsModule.css'

export function QuadraticFormsModule() {
  const {
    state,
    capabilities,
    computableMatrix,
    isMatrixValid,
    invalidCells,
    navigateTo,
    setMode,
    setActiveModule,
  } = useStudio()

  const qfResult = useMemo(() => {
    if (!computableMatrix) return null
    return computeQuadraticForm(computableMatrix)
  }, [computableMatrix])

  if (!isMatrixValid || !computableMatrix || !qfResult) {
    return (
      <div className="dn-qf-note dn-qf-note--failure" role="alert">
        <span>
          <strong>Quadratic Form Calculation Paused:</strong>{' '}
          {invalidCells.length} matrix cell
          {invalidCells.length === 1 ? '' : 's'} contain incomplete or invalid
          input. Resolve highlighted entries above before classifying Q(x) = xᵀAx.
        </span>
      </div>
    )
  }

  if (!capabilities.isSquare) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">
            SQUARE MATRIX REQUIRED
          </span>
          <h2>
            Quadratic Forms Are Undefined for {state.dimensions.rows}×
            {state.dimensions.cols} Matrices
          </h2>
          <p>
            The quadratic form <code className="dn-mono">Q(x) = xᵀAx</code>{' '}
            requires a square coefficient matrix. Your {state.dimensions.rows}×
            {state.dimensions.cols} matrix remains preserved in shared workspace
            state.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton variant="primary" onClick={() => setActiveModule('rank')}>
              Open Matrix Rank
            </GlowingButton>
            <GlowingButton variant="ghost" onClick={() => navigateTo('size-select')}>
              Size Selection
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  if (qfResult.status === 'unsupported') {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">
            4×4–6×6 SOLVER SCOPE
          </span>
          <h2>
            Quadratic Forms Support 1×1, 2×2, and 3×3 Matrices
          </h2>
          <p>
            {qfResult.reason} Explore Determinants or Matrix Rank for{' '}
            {state.dimensions.rows}×{state.dimensions.cols}, or select a 2×2 or
            3×3 matrix.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton variant="primary" onClick={() => setActiveModule('determinants')}>
              Open Determinants
            </GlowingButton>
            <GlowingButton variant="secondary" onClick={() => setActiveModule('rank')}>
              Open Matrix Rank
            </GlowingButton>
            <GlowingButton variant="ghost" onClick={() => navigateTo('size-select')}>
              Size Selection
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  if (qfResult.status !== 'ok') {
    return (
      <div className="dn-qf-note dn-qf-note--failure" role="alert">
        <strong>Numerical Failure:</strong>{' '}
        {qfResult.reason ||
          qfResult.reliabilityNotes?.[0] ||
          'Quadratic form evaluation halted due to IEEE-754 floating-point range limits.'}
      </div>
    )
  }

  if (state.mode === 'visualize') {
    return (
      <QuadraticFormsVisual
        qfResult={qfResult}
        onSwitchToMath={() => setMode('math')}
      />
    )
  }

  return <QuadraticFormsMath qfResult={qfResult} />
}

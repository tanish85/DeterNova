import { useMemo } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { computeDiagonalization } from '../../math/diagonalization.js'
import { useStudio } from '../../state/useStudio.js'
import { DiagonalizationMath } from './DiagonalizationMath.jsx'
import { DiagonalizationVisual } from './DiagonalizationVisual.jsx'
import './DiagonalizationModule.css'

export function DiagonalizationModule() {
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

  const diagResult = useMemo(() => {
    if (!computableMatrix) return null
    return computeDiagonalization(computableMatrix)
  }, [computableMatrix])

  if (!isMatrixValid || !computableMatrix || !diagResult) {
    return (
      <div className="dn-diag-note dn-diag-note--failure" role="alert">
        <span>
          <strong>Diagonalization Calculation Paused:</strong>{' '}
          {invalidCells.length} matrix cell
          {invalidCells.length === 1 ? '' : 's'} contain incomplete or invalid
          input. Resolve highlighted entries above before computing P, D, and P⁻¹.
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
            Diagonalization Is Undefined for {state.dimensions.rows}×
            {state.dimensions.cols} Matrices
          </h2>
          <p>
            Similarity factorization <code className="dn-mono">A = P D P⁻¹</code>{' '}
            applies strictly to square matrices. Your {state.dimensions.rows}×
            {state.dimensions.cols} matrix remains preserved in workspace state.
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

  if (diagResult.status === 'unsupported') {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">
            4×4–6×6 SOLVER SCOPE
          </span>
          <h2>
            Diagonalization Is Not Yet Supported for {state.dimensions.rows}×
            {state.dimensions.cols}
          </h2>
          <p>
            {diagResult.reason} Switch to Determinants or Matrix Rank, or test
            a 2×2 / 3×3 matrix.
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

  if (diagResult.status !== 'ok') {
    return (
      <div className="dn-diag-note dn-diag-note--failure" role="alert">
        <strong>Numerical Failure:</strong>{' '}
        {diagResult.reason ||
          diagResult.reliabilityNotes?.[0] ||
          'Diagonalization halted due to IEEE-754 floating-point range limits.'}
      </div>
    )
  }

  if (state.mode === 'visualize') {
    return (
      <DiagonalizationVisual
        matrix={computableMatrix}
        diagResult={diagResult}
        onSwitchToMath={() => setMode('math')}
      />
    )
  }

  return <DiagonalizationMath matrix={computableMatrix} diagResult={diagResult} />
}

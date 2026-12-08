import { useMemo } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { computeEigenDecomposition } from '../../math/eigenvectors.js'
import { useStudio } from '../../state/useStudio.js'
import { EigenMath } from './EigenMath.jsx'
import { EigenVisual } from './EigenVisual.jsx'
import './EigenModule.css'

export function EigenModule() {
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

  const decomposition = useMemo(() => {
    if (!computableMatrix) return null
    return computeEigenDecomposition(computableMatrix)
  }, [computableMatrix])

  // 1. Block computation while draft matrix contains invalid or incomplete entries
  if (!isMatrixValid || !computableMatrix || !decomposition) {
    return (
      <div className="dn-eigen-note dn-eigen-note--failure" role="alert">
        <span>
          <strong>Eigenvalue Calculation Paused:</strong>{' '}
          {invalidCells.length} matrix cell
          {invalidCells.length === 1 ? '' : 's'} contain incomplete or invalid
          input. Resolve highlighted entries above so characteristic
          polynomials and eigenvectors never run on stale values.
        </span>
      </div>
    )
  }

  // 2. Square-matrix gate
  if (!capabilities.isSquare) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">
            SQUARE MATRIX REQUIRED
          </span>
          <h2>
            Eigenvalues Are Undefined for {state.dimensions.rows}×
            {state.dimensions.cols} Matrices
          </h2>
          <p>
            Eigenvalues (<code className="dn-mono">Av = λv</code>) require a
            square <code className="dn-mono">n×n</code> operator mapping a vector
            space back to itself. Your {state.dimensions.rows}×
            {state.dimensions.cols} matrix remains preserved—explore Matrix Rank
            or choose a square dimension.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton
              variant="primary"
              onClick={() => setActiveModule('rank')}
            >
              Open Matrix Rank
            </GlowingButton>
            <GlowingButton
              variant="ghost"
              onClick={() => navigateTo('size-select')}
            >
              Size Selection
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  // 3. Explicit unsupported scope notice for 4×4–6×6 matrices
  if (decomposition.status === 'unsupported') {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--amber">
            4×4–6×6 ITERATIVE SOLVER SCOPE
          </span>
          <h2>
            Eigenvalue Analysis Is Not Yet Supported for {state.dimensions.rows}×
            {state.dimensions.cols}
          </h2>
          <p>
            {decomposition.reason} Determinants and Matrix Rank support full{' '}
            {state.dimensions.rows}×{state.dimensions.cols} calculations while
            preserving your active matrix entries.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton
              variant="primary"
              onClick={() => setActiveModule('determinants')}
            >
              Open Determinants
            </GlowingButton>
            <GlowingButton
              variant="secondary"
              onClick={() => setActiveModule('rank')}
            >
              Open Matrix Rank
            </GlowingButton>
            <GlowingButton
              variant="ghost"
              onClick={() => navigateTo('size-select')}
            >
              Try 2×2 or 3×3
            </GlowingButton>
          </div>
        </div>
      </div>
    )
  }

  // 4. Numerical failure guard before rendering math or visualization
  if (decomposition.status !== 'ok') {
    return (
      <div className="dn-eigen-note dn-eigen-note--failure" role="alert">
        <strong>Numerical Failure:</strong>{' '}
        {decomposition.reliabilityNotes?.[0] ||
          decomposition.reason ||
          'Eigenvalue solver halted cleanly due to IEEE-754 range limits.'}
      </div>
    )
  }

  // 5. Route between Visualization Mode and Mathematical Mode
  if (state.mode === 'visualize') {
    return (
      <EigenVisual
        matrix={computableMatrix}
        decomposition={decomposition}
        onSwitchToMath={() => setMode('math')}
      />
    )
  }

  return <EigenMath matrix={computableMatrix} decomposition={decomposition} />
}

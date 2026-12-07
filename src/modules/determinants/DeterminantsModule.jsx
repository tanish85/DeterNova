import { useMemo } from 'react'
import { GlowingButton } from '../../components/common/GlowingButton.jsx'
import { computeDeterminant } from '../../math/determinant.js'
import { useStudio } from '../../state/useStudio.js'
import { DeterminantsMath } from './DeterminantsMath.jsx'
import './DeterminantsMath.css'
import { DeterminantsVisual } from './DeterminantsVisual.jsx'

export function DeterminantsModule() {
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

  const detResult = useMemo(() => {
    if (!computableMatrix) return null
    return computeDeterminant(computableMatrix)
  }, [computableMatrix])

  // 1. Block computation whenever draft matrix contains invalid/empty cells
  if (!isMatrixValid || !computableMatrix) {
    return (
      <div className="dn-det-note dn-det-note--negative" role="alert">
        <span>
          <strong>Determinant Calculation Paused:</strong>{' '}
          {invalidCells.length} matrix cell
          {invalidCells.length === 1 ? '' : 's'} contain incomplete or invalid
          input. Resolve highlighted entries above so calculations never run on
          stale values.
        </span>
      </div>
    )
  }

  // 2. Square-matrix applicability gate (preserve matrix; never display fake determinant)
  if (!capabilities.isSquare) {
    return (
      <div className="dn-stage__canvas-shell dn-stage__canvas-shell--violet">
        <div className="dn-stage__grid-overlay" aria-hidden="true" />
        <div className="dn-stage__placeholder-content">
          <span className="dn-badge dn-badge--violet">
            SQUARE MATRIX REQUIRED
          </span>
          <h2>
            Determinants Are Undefined for {state.dimensions.rows}×
            {state.dimensions.cols} Matrices
          </h2>
          <p>
            The determinant is defined strictly for square{' '}
            <code className="dn-mono">n×n</code> matrices. Your{' '}
            {state.dimensions.rows}×{state.dimensions.cols} matrix remains
            preserved—adjust dimensions above or inspect rectangular properties
            in another module.
          </p>
          <div className="dn-stage__placeholder-actions">
            <GlowingButton
              variant="primary"
              onClick={() => setActiveModule('rank')}
            >
              Open Matrix Rank
            </GlowingButton>
            <GlowingButton
              variant="secondary"
              onClick={() => setActiveModule('toolkit')}
            >
              Open Matrix Toolkit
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

  // 3. Visualize vs Mathematical mode routing
  if (state.mode === 'visualize') {
    return (
      <DeterminantsVisual
        matrix={computableMatrix}
        dimensions={state.dimensions}
        capabilities={capabilities}
        detResult={detResult}
        onSwitchToMath={() => setMode('math')}
        onOpenSizeSelect={() => navigateTo('size-select')}
      />
    )
  }

  return (
    <DeterminantsMath
      matrix={computableMatrix}
      dimensions={state.dimensions}
      detResult={detResult}
    />
  )
}

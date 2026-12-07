import { useMemo } from 'react'
import { computeMatrixRank } from '../../math/matrixRank.js'
import { useStudio } from '../../state/useStudio.js'
import { MatrixRankMath } from './MatrixRankMath.jsx'
import { MatrixRankVisual } from './MatrixRankVisual.jsx'
import './MatrixRank.css'

export function MatrixRankModule() {
  const {
    state,
    computableMatrix,
    isMatrixValid,
    invalidCells,
    setMode,
  } = useStudio()

  const rankResult = useMemo(() => {
    if (!computableMatrix) return null
    return computeMatrixRank(computableMatrix)
  }, [computableMatrix])

  if (!isMatrixValid || !computableMatrix || !rankResult) {
    return (
      <div className="dn-rank-note dn-rank-note--failure" role="alert">
        <span>
          <strong>Rank Calculation Paused:</strong> {invalidCells.length} matrix
          cell{invalidCells.length === 1 ? '' : 's'} contain incomplete or invalid
          input. Resolve highlighted entries above so REF/RREF derivations never
          run on stale values.
        </span>
      </div>
    )
  }

  if (state.mode === 'visualize') {
    return (
      <MatrixRankVisual
        matrix={computableMatrix}
        rankResult={rankResult}
        onSwitchToMath={() => setMode('math')}
      />
    )
  }

  return <MatrixRankMath matrix={computableMatrix} rankResult={rankResult} />
}

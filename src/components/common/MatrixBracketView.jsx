import './MatrixBracketView.css'

export function MatrixBracketView({ matrix, label = 'A =', compact = false }) {
  const cols = matrix[0]?.length ?? 0

  return (
    <div className="dn-matrix-view">
      {label && <span className="dn-matrix-view__label">{label}</span>}
      <div
        className="dn-matrix-bracket-box"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, auto))` }}
        role="table"
        aria-label={`Matrix ${matrix.length} by ${cols}`}
      >
        {matrix.map((row, rIdx) =>
          row.map((val, cIdx) => (
            <span
              key={`${rIdx}-${cIdx}`}
              role="cell"
              className={[
                'dn-matrix-cell',
                compact || cols >= 5 ? 'dn-matrix-cell--compact' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {val}
            </span>
          ))
        )}
      </div>
    </div>
  )
}

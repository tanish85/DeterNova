import './MatrixBracketView.css'

export function MatrixBracketView({
  matrix,
  label = 'A =',
  compact = false,
  highlightCells = null,
  highlightTone = 'cyan',
  mutedRow = null,
  mutedCol = null,
}) {
  const cols = matrix[0]?.length ?? 0

  const highlightMap = new Map()
  if (Array.isArray(highlightCells)) {
    for (const item of highlightCells) {
      if (
        item &&
        typeof item.row === 'number' &&
        typeof item.col === 'number'
      ) {
        highlightMap.set(
          `${item.row}-${item.col}`,
          item.tone || highlightTone
        )
      }
    }
  }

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
          row.map((val, cIdx) => {
            const tone = highlightMap.get(`${rIdx}-${cIdx}`)
            const isMuted =
              !tone &&
              ((mutedRow !== null && rIdx === mutedRow) ||
                (mutedCol !== null && cIdx === mutedCol))

            return (
              <span
                key={`${rIdx}-${cIdx}`}
                role="cell"
                data-highlighted={tone ? 'true' : undefined}
                aria-label={
                  tone
                    ? `Row ${rIdx + 1} Column ${cIdx + 1}: ${val} (highlighted)`
                    : undefined
                }
                className={[
                  'dn-matrix-cell',
                  compact || cols >= 5 ? 'dn-matrix-cell--compact' : '',
                  tone ? `dn-matrix-cell--highlight-${tone}` : '',
                  isMuted ? 'dn-matrix-cell--muted' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {val}
              </span>
            )
          })
        )}
      </div>
    </div>
  )
}

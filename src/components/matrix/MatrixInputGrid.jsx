import { Fragment, useRef } from 'react'
import './MatrixInputGrid.css'

export function MatrixInputGrid({
  draftMatrix,
  cellErrors,
  onChangeCell,
  onCommitCell,
  onRevertCell,
}) {
  const rows = draftMatrix.length
  const cols = draftMatrix[0]?.length ?? 0
  const compact = cols >= 5 || rows >= 5
  const inputRefs = useRef({})

  const focusCell = (r, c) => {
    const key = `${r}-${c}`
    const el = inputRefs.current[key]
    if (el) {
      el.focus()
      el.select()
    }
  }

  const handleKeyDown = (e, r, c) => {
    const input = e.currentTarget

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (r > 0) focusCell(r - 1, c)
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (r < rows - 1) focusCell(r + 1, c)
      return
    }

    if (e.key === 'ArrowLeft') {
      const atStart =
        input.selectionStart === 0 && input.selectionEnd === 0
      if (atStart) {
        e.preventDefault()
        if (c > 0) {
          focusCell(r, c - 1)
        } else if (r > 0) {
          focusCell(r - 1, cols - 1)
        }
      }
      return
    }

    if (e.key === 'ArrowRight') {
      const len = input.value.length
      const atEnd =
        input.selectionStart === len && input.selectionEnd === len
      if (atEnd) {
        e.preventDefault()
        if (c < cols - 1) {
          focusCell(r, c + 1)
        } else if (r < rows - 1) {
          focusCell(r + 1, 0)
        }
      }
      return
    }

    if (e.key === 'Enter') {
      e.preventDefault()
      onCommitCell(r, c)
      if (c < cols - 1) {
        focusCell(r, c + 1)
      } else if (r < rows - 1) {
        focusCell(r + 1, 0)
      }
      return
    }

    if (e.key === 'Escape') {
      e.preventDefault()
      if (cellErrors[r]?.[c]) {
        onRevertCell(r, c)
      } else {
        input.blur()
      }
    }
  }

  return (
    <div className="dn-input-matrix-scroll">
      <div className="dn-input-matrix-wrap">
        <span className="dn-input-matrix-label">A =</span>

        <div className="dn-input-matrix-bracket">
          <div
            className="dn-input-matrix-grid"
            style={{
              gridTemplateColumns: `auto repeat(${cols}, minmax(0, auto))`,
            }}
            role="grid"
            aria-label={`Editable ${rows} by ${cols} matrix`}
          >
            {/* Column index header row */}
            <span aria-hidden="true" />
            {Array.from({ length: cols }, (_, cIdx) => (
              <span key={`col-${cIdx}`} className="dn-input-matrix-col-head">
                c{cIdx + 1}
              </span>
            ))}

            {draftMatrix.map((row, rIdx) => (
              <Fragment key={`row-${rIdx}`}>
                <span className="dn-input-matrix-row-head">r{rIdx + 1}</span>
                {row.map((cellValue, cIdx) => {
                  const error = cellErrors[rIdx]?.[cIdx]
                  const isInvalid = Boolean(error)

                  return (
                    <input
                      key={`${rIdx}-${cIdx}`}
                      ref={(node) => {
                        inputRefs.current[`${rIdx}-${cIdx}`] = node
                      }}
                      type="text"
                      inputMode="decimal"
                      aria-label={`Row ${rIdx + 1}, Column ${cIdx + 1}`}
                      aria-invalid={isInvalid}
                      title={error || `A[${rIdx + 1}, ${cIdx + 1}]`}
                      value={cellValue}
                      className={[
                        'dn-matrix-input-cell',
                        compact ? 'dn-matrix-input-cell--compact' : '',
                        isInvalid ? 'is-invalid' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onChange={(e) =>
                        onChangeCell(rIdx, cIdx, e.target.value)
                      }
                      onBlur={() => onCommitCell(rIdx, cIdx)}
                      onKeyDown={(e) => handleKeyDown(e, rIdx, cIdx)}
                    />
                  )
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

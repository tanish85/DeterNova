import { MatrixDimensionControls } from './MatrixDimensionControls.jsx'
import { MatrixInputGrid } from './MatrixInputGrid.jsx'
import { MatrixPresetBar } from './MatrixPresetBar.jsx'
import './MatrixEditorPanel.css'

export function MatrixEditorPanel({
  dimensions,
  sizePreset,
  capabilities,
  draftMatrix,
  cellErrors,
  invalidCells,
  hasValidationErrors,
  onResize,
  onChangeCell,
  onCommitCell,
  onRevertCell,
  onApplyPreset,
  onReset,
}) {
  const firstError = invalidCells[0]

  return (
    <section
      className="dn-glass-elevated dn-editor-panel"
      aria-label="Interactive matrix editor"
    >
      <div className="dn-editor-panel__top">
        <div className="dn-editor-panel__heading">
          <span className="dn-editor-panel__eyebrow">
            Matrix Input · {dimensions.rows}×{dimensions.cols}
          </span>
          <h2>Edit Matrix Entries &amp; Dimensions</h2>
        </div>

        <MatrixDimensionControls
          dimensions={dimensions}
          sizePreset={sizePreset}
          onResize={onResize}
        />
      </div>

      <div className="dn-editor-panel__body">
        <MatrixInputGrid
          draftMatrix={draftMatrix}
          cellErrors={cellErrors}
          onChangeCell={onChangeCell}
          onCommitCell={onCommitCell}
          onRevertCell={onRevertCell}
        />

        <p className="dn-editor-panel__hint">
          <strong>Navigation:</strong> Use Arrow keys or{' '}
          <code className="dn-mono">Enter</code> to move across cells,{' '}
          <code className="dn-mono">Esc</code> to revert an invalid entry.
          Resizing preserves overlapping entries and initializes new cells to 0.
        </p>
      </div>

      {hasValidationErrors && firstError && (
        <div className="dn-validation-banner" role="alert">
          <span>
            <strong>Input Validation Required:</strong>{' '}
            {invalidCells.length} cell{invalidCells.length > 1 ? 's' : ''}{' '}
            need a valid real number before calculations can run.
          </span>
          <span className="dn-validation-banner__details">
            Row {firstError.row + 1}, Col {firstError.col + 1}:{' '}
            {firstError.error}
          </span>
        </div>
      )}

      <div className="dn-editor-panel__footer">
        <MatrixPresetBar
          isSquare={capabilities.isSquare}
          onApplyPreset={onApplyPreset}
          onReset={onReset}
        />
      </div>
    </section>
  )
}

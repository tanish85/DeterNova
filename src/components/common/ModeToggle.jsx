import './ModeToggle.css'

export function ModeToggle({ mode, onChange, canVisualize, visualTag }) {
  return (
    <div
      className="dn-mode-toggle"
      role="tablist"
      aria-label="Workspace view mode"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'visualize'}
        data-mode="visualize"
        className={[
          'dn-mode-toggle__btn',
          mode === 'visualize' ? 'is-active' : '',
          !canVisualize ? 'is-limited' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={() => onChange('visualize')}
        title={
          canVisualize
            ? 'Interactive geometric visualization'
            : 'Visualization supports 2×2 and 3×3 matrices only'
        }
      >
        <span>Visualize</span>
        <span className="dn-mode-toggle__chip">
          {canVisualize ? visualTag : '2×2 / 3×3'}
        </span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={mode === 'math'}
        data-mode="math"
        className={[
          'dn-mode-toggle__btn',
          mode === 'math' ? 'is-active' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={() => onChange('math')}
      >
        <span>Mathematical</span>
        <span className="dn-mode-toggle__chip">m×n</span>
      </button>
    </div>
  )
}

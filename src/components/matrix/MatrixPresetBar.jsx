import { MATRIX_PRESETS } from '../../math/matrixPresets.js'
import './MatrixPresetBar.css'

export function MatrixPresetBar({
  isSquare,
  onApplyPreset,
  onReset,
}) {
  return (
    <div className="dn-preset-bar" aria-label="Matrix presets and reset">
      <div className="dn-preset-bar__group">
        <span className="dn-preset-bar__label">Presets</span>
        {MATRIX_PRESETS.map((preset) => {
          const disabled = preset.requiresSquare && !isSquare

          return (
            <button
              key={preset.id}
              type="button"
              className="dn-preset-chip"
              disabled={disabled}
              title={
                disabled
                  ? `${preset.label} requires a square n×n matrix`
                  : preset.description
              }
              onClick={() => onApplyPreset(preset.id)}
            >
              {preset.label}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        className="dn-preset-chip dn-preset-chip--reset"
        onClick={onReset}
        title="Reset to starter matrix for current dimensions"
      >
        Reset Matrix
      </button>
    </div>
  )
}

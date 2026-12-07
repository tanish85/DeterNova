import { MAX_DIMENSION, MIN_DIMENSION } from '../../state/studioConfig.js'
import './MatrixDimensionControls.css'

export function MatrixDimensionControls({
  dimensions,
  sizePreset,
  onResize,
}) {
  const { rows, cols } = dimensions

  return (
    <div className="dn-dim-controls" aria-label="Matrix dimensions">
      <div className="dn-dim-quick" role="group" aria-label="Quick dimension presets">
        <button
          type="button"
          data-preset="2x2"
          className={[
            'dn-dim-quick__btn',
            sizePreset === '2x2' ? 'is-active' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={() => onResize(2, 2)}
        >
          2×2
        </button>
        <button
          type="button"
          data-preset="3x3"
          className={[
            'dn-dim-quick__btn',
            sizePreset === '3x3' ? 'is-active' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onClick={() => onResize(3, 3)}
        >
          3×3
        </button>
        {sizePreset === 'custom' && (
          <span
            data-preset="custom"
            className="dn-dim-quick__btn is-active"
            aria-label="Custom dimensions active"
          >
            Custom {rows}×{cols}
          </span>
        )}
      </div>

      <div className="dn-dim-steppers">
        <div className="dn-inline-stepper">
          <span className="dn-inline-stepper__label">R</span>
          <button
            type="button"
            className="dn-inline-stepper__btn"
            aria-label="Decrease rows"
            disabled={rows <= MIN_DIMENSION}
            onClick={() => onResize(rows - 1, cols)}
          >
            −
          </button>
          <span className="dn-inline-stepper__val">{rows}</span>
          <button
            type="button"
            className="dn-inline-stepper__btn"
            aria-label="Increase rows"
            disabled={rows >= MAX_DIMENSION}
            onClick={() => onResize(rows + 1, cols)}
          >
            +
          </button>
        </div>

        <div className="dn-inline-stepper">
          <span className="dn-inline-stepper__label">C</span>
          <button
            type="button"
            className="dn-inline-stepper__btn"
            aria-label="Decrease columns"
            disabled={cols <= MIN_DIMENSION}
            onClick={() => onResize(rows, cols - 1)}
          >
            −
          </button>
          <span className="dn-inline-stepper__val">{cols}</span>
          <button
            type="button"
            className="dn-inline-stepper__btn"
            aria-label="Increase columns"
            disabled={cols >= MAX_DIMENSION}
            onClick={() => onResize(rows, cols + 1)}
          >
            +
          </button>
        </div>
      </div>
    </div>
  )
}

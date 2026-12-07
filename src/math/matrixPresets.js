import { clampDimension } from './matrixUtils.js'

export const MATRIX_PRESETS = [
  {
    id: 'zero',
    label: 'Zero',
    requiresSquare: false,
    description: 'All entries set to 0',
  },
  {
    id: 'identity',
    label: 'Identity',
    requiresSquare: true,
    description: '1 on main diagonal, 0 elsewhere',
  },
  {
    id: 'diagonal',
    label: 'Diagonal',
    requiresSquare: true,
    description: 'Non-zero main diagonal entries, 0 off-diagonal',
  },
  {
    id: 'upperTriangular',
    label: 'Upper Triangular',
    requiresSquare: true,
    description: 'Zero entries strictly below the main diagonal',
  },
  {
    id: 'lowerTriangular',
    label: 'Lower Triangular',
    requiresSquare: true,
    description: 'Zero entries strictly above the main diagonal',
  },
]

/**
 * Generates a deterministic preset matrix for the given dimensions.
 * Returns null if a square-only preset is requested for a rectangular matrix.
 */
export function generatePresetMatrix(presetId, rows, cols) {
  const safeRows = clampDimension(rows)
  const safeCols = clampDimension(cols)
  const isSquare = safeRows === safeCols

  const definition = MATRIX_PRESETS.find((preset) => preset.id === presetId)
  if (!definition) return null
  if (definition.requiresSquare && !isSquare) return null

  return Array.from({ length: safeRows }, (_, r) =>
    Array.from({ length: safeCols }, (__, c) => {
      switch (presetId) {
        case 'zero':
          return 0
        case 'identity':
          return r === c ? 1 : 0
        case 'diagonal':
          return r === c ? r + 1 : 0
        case 'upperTriangular':
          return r <= c ? c - r + 1 : 0
        case 'lowerTriangular':
          return r >= c ? r - c + 1 : 0
        default:
          return 0
      }
    })
  )
}

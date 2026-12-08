export const MIN_DIMENSION = 1
export const MAX_DIMENSION = 6

export const MODULE_DEFINITIONS = [
  {
    id: 'determinants',
    order: '01',
    title: 'Determinants',
    shortTitle: 'Determinants',
    requiresSquare: true,
    visualSummary: 'Signed area (2D) & volume (3D) scaling viewport.',
    mathSummary: 'Cofactor expansion, minor submatrices, and invertibility diagnostics.',
    formula: 'det(A)',
  },
  {
    id: 'rank',
    order: '02',
    title: 'Matrix Rank',
    shortTitle: 'Matrix Rank',
    requiresSquare: false,
    visualSummary: 'Column-space span & nullspace collapse projection.',
    mathSummary: 'Row-reduced echelon form (RREF), pivot columns, and Rank-Nullity.',
    formula: 'rank(A)',
  },
  {
    id: 'eigen',
    order: '03',
    title: 'Eigenvalues & Eigenvectors',
    shortTitle: 'Eigenvalues & Vectors',
    requiresSquare: true,
    visualSummary: 'Invariant eigenspace rays and vector scaling behavior.',
    mathSummary: 'Characteristic polynomial roots and eigenspace basis vectors.',
    formula: 'Av = λv',
  },
  {
    id: 'diagonalization',
    order: '04',
    title: 'Diagonalization',
    shortTitle: 'Diagonalization',
    requiresSquare: true,
    visualSummary: 'Staged eigenbasis alignment, axis scaling, and restoration.',
    mathSummary: 'P D P⁻¹ decomposition and geometric multiplicity verification.',
    formula: 'A = P D P⁻¹',
  },
  {
    id: 'quadraticForms',
    order: '05',
    title: 'Quadratic Forms',
    shortTitle: 'Quadratic Forms',
    requiresSquare: true,
    visualSummary: 'Symmetric-part conic contours (2D) and level surfaces (3D).',
    mathSummary: 'Symmetric part A_s = ½(A + Aᵀ), Sylvester minors, and definiteness.',
    formula: 'xᵀ A_s x',
  },
  {
    id: 'toolkit',
    order: '06',
    title: 'Matrix Toolkit',
    shortTitle: 'Matrix Toolkit',
    requiresSquare: false,
    visualSummary: 'Comparative transformation preview for compatible 2×2 / 3×3 ops.',
    mathSummary:
      'Transpose, addition/subtraction, multiplication, scalar scaling, inverse, trace, det, minors/cofactors, and adjugate.',
    formula: 'Ops(A)',
  },
]

/**
 * Generates a clean, deterministic placeholder matrix for the selected dimensions.
 * Contains no mathematical solver logic — purely initializes starter entries.
 */
export function createPlaceholderMatrix(rows, cols) {
  const safeRows = Math.max(MIN_DIMENSION, Math.min(MAX_DIMENSION, rows))
  const safeCols = Math.max(MIN_DIMENSION, Math.min(MAX_DIMENSION, cols))

  return Array.from({ length: safeRows }, (_, r) =>
    Array.from({ length: safeCols }, (__, c) => {
      if (safeRows === 2 && safeCols === 2) {
        const starter2x2 = [
          [2, 1],
          [0, 1],
        ]
        return starter2x2[r][c]
      }
      if (safeRows === 3 && safeCols === 3) {
        const starter3x3 = [
          [1, 0, 1],
          [0, 2, 0],
          [0, 0, 1],
        ]
        return starter3x3[r][c]
      }
      if (r === c) return 1
      if (Math.abs(r - c) === 1) return r < c ? 1 : 0
      return 0
    })
  )
}

export function getDimensionCapabilities({ rows, cols }) {
  const isSquare = rows === cols
  const is2DVisual = rows === 2 && cols === 2
  const is3DVisual = rows === 3 && cols === 3
  const canVisualize = is2DVisual || is3DVisual

  let visualLabel = 'Mathematical Mode Only'
  if (is2DVisual) visualLabel = '2D Visualization Enabled'
  if (is3DVisual) visualLabel = '3D Visualization Enabled'

  return {
    isSquare,
    is2DVisual,
    is3DVisual,
    canVisualize,
    visualLabel,
  }
}

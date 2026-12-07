import { formatComplexNumber, formatMathNumber } from './numberFormat.js'

function formatRealMatrixDisplay(mat) {
  return mat.map((row) => row.map((v) => formatMathNumber(v, 5)))
}

function formatComplexMatrixDisplay(mat) {
  return mat.map((row) => row.map((z) => formatComplexNumber(z, 5)))
}

/**
 * Generates deterministic derivation steps for Diagonalization A = P D P⁻¹
 * directly from `computeDiagonalization` output.
 */
export function generateDiagonalizationSteps(diagResult) {
  if (!diagResult || !diagResult.isSupported || diagResult.status !== 'ok') {
    return {
      steps: [],
      totalSteps: 0,
    }
  }

  const n = diagResult.dimension
  const decomp = diagResult.eigenDecomposition
  const diagHighlights = Array.from({ length: n }, (_, i) => ({
    row: i,
    col: i,
    tone: 'amber',
  }))

  const steps = []
  let num = 1
  const push = (payload) => {
    steps.push({ stepNumber: num, ...payload })
    num += 1
  }

  // 1. Original Matrix A
  push({
    stage: 'eigen',
    title: 'Original Square Matrix A',
    expression: `A ∈ ℝ^{${n}×${n}}`,
    explanation: `Determine whether A can be factored as A = P D P⁻¹ with invertible eigenbasis matrix P and diagonal matrix D.`,
    matrixDisplay: {
      label: 'A =',
      matrix: formatRealMatrixDisplay(diagResult.originalMatrix),
    },
    highlights: null,
  })

  // 2. Eigenvalues
  const lambdaList = decomp.eigenvalues
    .map(
      (e, idx) =>
        `λ_${idx + 1} = ${formatComplexNumber(e.value, 5)} (m_a = ${e.algebraicMultiplicity})`
    )
    .join(' ;  ')

  push({
    stage: 'eigen',
    title: 'Compute Characteristic Eigenvalues',
    expression: lambdaList,
    explanation: decomp.hasComplexEigenvalues
      ? 'Characteristic roots include non-real complex conjugate pairs, so diagonal entries of D lie in ℂ.'
      : 'All eigenvalues of A are real numbers forming the candidate diagonal entries of D.',
    matrixDisplay: null,
    highlights: null,
  })

  // 3. Eigenvectors for each eigenvalue
  const eigVecSummary = decomp.eigenspaces
    .map((sp, idx) => {
      const vecs =
        sp.vectors.length > 0
          ? sp.vectors
              .map(
                (v) =>
                  `[${v.vector.map((c) => formatComplexNumber(c, 4)).join(', ')}]ᵀ`
              )
              .join(', ')
          : 'none'
      return `E(λ_${idx + 1}): { ${vecs} }`
    })
    .join('  |  ')

  push({
    stage: 'eigen',
    title: 'Solve Eigenspaces (A − λI)v = 0',
    expression: eigVecSummary,
    explanation:
      'Find a linearly independent eigenvector basis for every distinct eigenvalue from the nullspace of A − λI.',
    matrixDisplay: null,
    highlights: null,
  })

  // 4. Multiplicity Grouping
  const multStr = decomp.eigenspaces
    .map(
      (sp, idx) =>
        `λ_${idx + 1}: m_a=${sp.algebraicMultiplicity}, m_g=${sp.geometricMultiplicity}`
    )
    .join(' ;  ')

  push({
    stage: 'check',
    title: 'Compare Algebraic vs. Geometric Multiplicities',
    expression: multStr,
    explanation:
      'A matrix is diagonalizable if and only if m_g = m_a for every eigenvalue (equivalently, the sum of geometric multiplicities equals n).',
    matrixDisplay: null,
    highlights: null,
  })

  // 5. Count Independent Eigenvectors
  push({
    stage: 'check',
    title: 'Count Total Independent Eigenvectors',
    expression: `∑ m_g = ${decomp.totalGeometricMultiplicity}  vs.  n = ${n}`,
    explanation:
      decomp.totalGeometricMultiplicity === n
        ? `Collected ${n} linearly independent eigenvectors—enough to form an invertible ${n}×${n} change-of-basis matrix P.`
        : `Only ${decomp.totalGeometricMultiplicity} independent eigenvectors exist in dimension ${n}. Because P requires ${n} independent columns, matrix A is defective and not diagonalizable.`,
    matrixDisplay: null,
    highlights: null,
  })

  if (
    diagResult.diagonalizationType === 'not-diagonalizable' ||
    !diagResult.matrixP ||
    !diagResult.matrixPInverse
  ) {
    push({
      stage: 'conclusion',
      title: 'Final Conclusion: Not Diagonalizable',
      expression: 'A ≠ P D P⁻¹ (Defective Eigenspace)',
      explanation:
        diagResult.reason ||
        'Insufficient independent eigenvectors exist to construct an invertible P.',
      matrixDisplay: null,
      highlights: null,
    })

    return { steps, totalSteps: steps.length }
  }

  // 6. Construct P
  push({
    stage: 'construct',
    title: 'Construct Eigenbasis Matrix P',
    expression: diagResult.isDiagonalizableOverR
      ? 'P = [v₁ … vₙ] ∈ ℝ^{n×n}'
      : 'P = [v₁ … vₙ] ∈ ℂ^{n×n}',
    explanation:
      'Place the n normalized, linearly independent eigenvectors side by side as columns of P.',
    matrixDisplay: {
      label: 'P =',
      matrix: formatComplexMatrixDisplay(diagResult.matrixP),
    },
    highlights: null,
  })

  // 7. Construct D
  push({
    stage: 'construct',
    title: 'Construct Diagonal Matrix D',
    expression: 'D_{ii} = λ_i (matched in exact column order of P)',
    explanation:
      'Each column vᵢ in P pairs with its corresponding eigenvalue λᵢ on the main diagonal of D.',
    matrixDisplay: {
      label: 'D =',
      matrix: formatComplexMatrixDisplay(diagResult.matrixD),
    },
    highlights: diagHighlights,
  })

  // 8. Calculate P⁻¹
  push({
    stage: 'verify',
    title: 'Invert Eigenbasis Matrix P⁻¹',
    expression: `P · P⁻¹ = I_${n} (min relative pivot = ${diagResult.eigenbasisConditionPivot.toExponential(2)})`,
    explanation:
      'Compute P⁻¹ via Gauss-Jordan elimination on [P | I]. Linear independence of eigenvectors ensures P is nonsingular.',
    matrixDisplay: {
      label: 'P⁻¹ =',
      matrix: formatComplexMatrixDisplay(diagResult.matrixPInverse),
    },
    highlights: null,
  })

  // 9. Calculate P D P⁻¹
  push({
    stage: 'verify',
    title: 'Compute Triple Product P · D · P⁻¹',
    expression: 'A_reconstructed = P · D · P⁻¹',
    explanation:
      'Multiply P, D, and P⁻¹ to map standard coordinates to eigenbasis (P⁻¹), scale by λᵢ (D), and restore original basis (P).',
    matrixDisplay: {
      label: 'P D P⁻¹ =',
      matrix: formatComplexMatrixDisplay(diagResult.reconstructedMatrix),
    },
    highlights: null,
  })

  // 10. Compare with A
  push({
    stage: 'verify',
    title: 'Compare Reconstruction Against Original Matrix A',
    expression: `||P D P⁻¹ − A||_rel = ${diagResult.reconstructionRelError.toExponential(3)}`,
    explanation:
      diagResult.reconstructionRelError <= 1e-8
        ? 'Reconstructed P D P⁻¹ agrees closely with original matrix A within IEEE-754 double precision.'
        : 'Reconstruction exhibits noticeable residual error due to skewed eigenvector conditioning.',
    matrixDisplay: null,
    highlights: null,
  })

  // 11. Final Conclusion
  push({
    stage: 'conclusion',
    title: diagResult.isDiagonalizableOverR
      ? 'Final Conclusion: Real Diagonalizable'
      : 'Final Conclusion: Diagonalizable Over ℂ Only',
    expression: diagResult.isDiagonalizableOverR
      ? 'A = P D P⁻¹ holds over ℝ'
      : 'A = P D P⁻¹ holds over ℂ (not over ℝ)',
    explanation: diagResult.reason,
    matrixDisplay: null,
    highlights: null,
  })

  return { steps, totalSteps: steps.length }
}

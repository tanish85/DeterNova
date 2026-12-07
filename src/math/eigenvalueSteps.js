import {
  formatComplexNumber,
  formatMathNumber,
  normalizeSignedZero,
} from './numberFormat.js'

function buildIdentityMatrix(n) {
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => (r === c ? 1 : 0))
  )
}

function formatMatrixWithLambda(matrix) {
  return matrix.map((row, r) =>
    row.map((val, c) => {
      const numStr = formatMathNumber(val, 6)
      if (r !== c) return numStr
      if (normalizeSignedZero(val) === 0) return '−λ'
      return `${numStr} − λ`
    })
  )
}

function formatComplexMatrixForDisplay(mat) {
  return mat.map((row) => row.map((z) => formatComplexNumber(z, 5)))
}

function formatVectorColumn(vec) {
  return vec.map((z) => [formatComplexNumber(z, 5)])
}

function formatLinearTerm(coeff, symbol) {
  const val = normalizeSignedZero(coeff)
  if (!Number.isFinite(val)) return `+ (overflow)·${symbol}`
  if (val === 0) return ''
  const abs = Math.abs(val)
  const mag = abs === 1 ? '' : `${formatMathNumber(abs, 6)}`
  return val < 0 ? ` − ${mag}${symbol}` : ` + ${mag}${symbol}`
}

function formatConstantTerm(coeff) {
  const val = normalizeSignedZero(coeff)
  if (!Number.isFinite(val)) return '+ (overflow)'
  if (val === 0) return ''
  const abs = Math.abs(val)
  return val < 0
    ? ` − ${formatMathNumber(abs, 6)}`
    : ` + ${formatMathNumber(abs, 6)}`
}

export function formatCharacteristicPolynomialText(eigenResult) {
  const poly = eigenResult?.characteristicPolynomial
  if (!poly) return '—'
  const n = eigenResult.dimension

  if (n === 1) {
    return `λ${formatConstantTerm(-poly.trace)} = 0`
  }

  if (n === 2) {
    return `λ²${formatLinearTerm(-poly.trace, 'λ')}${formatConstantTerm(poly.determinant)} = 0`
  }

  return `λ³${formatLinearTerm(-poly.trace, 'λ²')}${formatLinearTerm(poly.minorSum2x2, 'λ')}${formatConstantTerm(-poly.determinant)} = 0`
}

function buildExpansionFormulaText(eigenResult) {
  const n = eigenResult.dimension
  const poly = eigenResult.characteristicPolynomial

  if (n === 1) {
    return `det(A − λI) = (${formatMathNumber(eigenResult.originalMatrix[0][0], 6)}) − λ`
  }

  if (n === 2) {
    return `det(A − λI) = λ² − tr(A)·λ + det(A), where tr(A) = ${formatMathNumber(poly.trace, 6)} and det(A) = ${formatMathNumber(poly.determinant, 6)}`
  }

  return `det(A − λI) = −[λ³ − tr(A)·λ² + (M₁₁ + M₂₂ + M₃₃)·λ − det(A)], with tr(A) = ${formatMathNumber(poly.trace, 6)}, ∑Mᵢᵢ = ${formatMathNumber(poly.minorSum2x2, 6)}, det(A) = ${formatMathNumber(poly.determinant, 6)}`
}

function getSolverDescription(solverMethod, discriminant) {
  switch (solverMethod) {
    case 'direct-1x1':
      return 'Solved directly from the linear characteristic equation λ − a₁₁ = 0.'
    case 'triangular-diagonal-2x2':
    case 'triangular-diagonal-3x3':
      return 'Matrix is triangular; diagonal entries yield exact eigenvalues directly while characteristic coefficients confirm the polynomial identity.'
    case 'symmetric-jacobi-3x3':
      return 'Matrix is real symmetric; solved via orthogonal 3×3 Jacobi rotations to preserve closely spaced real eigenvalues at full IEEE-754 precision.'
    case 'quadratic-real':
      return `Solved quadratic characteristic equation with positive discriminant Δ = ${formatMathNumber(discriminant, 6)} > 0, giving two distinct real eigenvalues.`
    case 'quadratic-repeated':
      return `Discriminant Δ = ${formatMathNumber(discriminant, 6)} lies at zero; gives a repeated real eigenvalue of algebraic multiplicity 2.`
    case 'quadratic-complex':
      return `Solved quadratic characteristic equation with negative discriminant Δ = ${formatMathNumber(discriminant, 6)} < 0, giving a complex conjugate pair.`
    case 'cubic-triple-real':
      return 'Depressed cubic has p = 0 and q = 0, yielding a triple real root of algebraic multiplicity 3.'
    case 'cubic-repeated-real':
      return 'Depressed cubic discriminant lies near zero, yielding a repeated real root and a complementary simple real root.'
    case 'cubic-viete-trigonometric':
      return 'Depressed cubic has negative discriminant (three real roots); solved via Viète’s trigonometric formula without intermediate complex numbers.'
    case 'cubic-cardano-complex-pair':
    case 'cubic-cardano-complex':
    case 'cubic-cardano-deflated':
      return 'Solved real root via Cardano’s formula, then deflated the cubic to obtain the remaining quadratic pair of complex conjugate eigenvalues.'
    default:
      return 'Solved characteristic polynomial p(λ) = 0.'
  }
}

function buildDiagonalHighlights(n, tone = 'amber') {
  return Array.from({ length: n }, (_, i) => ({ row: i, col: i, tone }))
}

/**
 * Generates deterministic educational derivation steps directly from the
 * computed `computeEigenDecomposition` result without inventing or duplicating math.
 */
export function generateEigenDerivationSteps(decomposition) {
  if (
    !decomposition ||
    !decomposition.isSupported ||
    decomposition.status !== 'ok'
  ) {
    return {
      steps: [],
      polynomialText: '',
      totalSteps: 0,
    }
  }

  const n = decomposition.dimension
  const matrixA = decomposition.originalMatrix
  const identityI = buildIdentityMatrix(n)
  const polyText = formatCharacteristicPolynomialText(decomposition)
  const expansionText = buildExpansionFormulaText(decomposition)
  const steps = []
  let stepCounter = 1

  const pushStep = (payload) => {
    steps.push({
      stepNumber: stepCounter,
      ...payload,
    })
    stepCounter += 1
  }

  // 1. Original Matrix A
  pushStep({
    stage: 'polynomial',
    title: 'Original Square Matrix A',
    expression: `A ∈ ℝ^{${n}×${n}}`,
    explanation: `Begin with the ${n}×${n} square matrix A from shared workspace state.`,
    matrixDisplay: {
      label: 'A =',
      matrix: matrixA.map((r) => r.map((v) => formatMathNumber(v, 6))),
    },
    highlights: null,
  })

  // 2. Identity Matrix I
  pushStep({
    stage: 'polynomial',
    title: 'Identity Matrix I',
    expression: `I_${n} ∈ ℝ^{${n}×${n}}`,
    explanation: `Introduce the ${n}×${n} identity matrix I so λI acts solely along the main diagonal.`,
    matrixDisplay: {
      label: `I_${n} =`,
      matrix: identityI,
    },
    highlights: buildDiagonalHighlights(n, 'cyan'),
  })

  // 3. Form A - λI
  pushStep({
    stage: 'polynomial',
    title: 'Construct A − λI',
    expression: 'Av = λv  ⟺  (A − λI)v = 0',
    explanation:
      'Subtract λ along each diagonal entry. Non-trivial solutions v ≠ 0 exist precisely when A − λI is singular.',
    matrixDisplay: {
      label: 'A − λI =',
      matrix: formatMatrixWithLambda(matrixA),
    },
    highlights: buildDiagonalHighlights(n, 'amber'),
  })

  // 4. Characteristic Determinant
  pushStep({
    stage: 'polynomial',
    title: 'Characteristic Determinant',
    expression: 'det(A − λI) = 0',
    explanation:
      'A square matrix maps some nonzero vector to zero if and only if its determinant vanishes.',
    matrixDisplay: null,
    highlights: null,
  })

  // 5. Polynomial Expansion
  pushStep({
    stage: 'polynomial',
    title: 'Characteristic Polynomial Expansion',
    expression: expansionText,
    explanation:
      'Expand det(A − λI) using invariant matrix scalars (trace, principal minors, and determinant).',
    matrixDisplay: null,
    highlights: null,
  })

  // 6. Simplified Polynomial
  pushStep({
    stage: 'polynomial',
    title: 'Simplified Characteristic Equation',
    expression: `p(λ) = ${polyText}`,
    explanation:
      'Collect powers of λ to obtain the monic characteristic polynomial whose roots are the eigenvalues of A.',
    matrixDisplay: null,
    highlights: null,
  })

  // 7. Solve Roots (Eigenvalues)
  const rootSummary = decomposition.eigenvalues
    .map(
      (e, idx) =>
        `λ_${idx + 1} = ${formatComplexNumber(e.value, 6)} (m_a = ${e.algebraicMultiplicity})`
    )
    .join(' ;   ')

  pushStep({
    stage: 'solver',
    title: 'Solve Characteristic Equation for Eigenvalues',
    expression: rootSummary,
    explanation: getSolverDescription(
      decomposition.solverMethod,
      decomposition.discriminant
    ),
    matrixDisplay: null,
    highlights: null,
  })

  // 8–12. Per-Eigenvalue Derivation Sequence
  decomposition.eigenspaces.forEach((space, idx) => {
    const lambdaLabel = formatComplexNumber(space.eigenvalue, 6)
    const lambdaTag = `λ_${idx + 1}`

    // 8. Eigenvalue selection
    pushStep({
      stage: 'eigenspace',
      eigenvalueIndex: idx,
      title: `Select Eigenvalue ${lambdaTag} = ${lambdaLabel}`,
      expression: `${lambdaTag} = ${lambdaLabel},  algebraic multiplicity m_a = ${space.algebraicMultiplicity}`,
      explanation: space.isReal
        ? `Analyze the real eigenvalue ${lambdaTag} and determine its invariant eigenspace E_{${lambdaTag}} = Null(A − λI).`
        : `Analyze the complex eigenvalue ${lambdaTag} = ${lambdaLabel}. Its nullspace produces complex eigenvectors over ℂ^${n} rather than real invariant directions in ℝ^${n}.`,
      matrixDisplay: null,
      highlights: null,
    })

    // 9. Form A - λ_k I
    pushStep({
      stage: 'eigenspace',
      eigenvalueIndex: idx,
      title: `Form Homogeneous System (A − ${lambdaTag}I)v = 0`,
      expression: `(A − (${lambdaLabel})I) v = 0`,
      explanation: `Substitute ${lambdaTag} = ${lambdaLabel} along the main diagonal to obtain the numerical coefficient matrix for the homogeneous system.`,
      matrixDisplay: {
        label: `A − ${lambdaTag}I =`,
        matrix: formatComplexMatrixForDisplay(space.shiftedMatrix),
      },
      highlights: buildDiagonalHighlights(n, 'amber'),
    })

    // 10. Row reduction & free variables
    const pivotStr =
      space.pivotColumns.length > 0
        ? space.pivotColumns.map((c) => `x_${c + 1}`).join(', ')
        : 'None'
    const freeStr =
      space.freeColumns.length > 0
        ? space.freeColumns.map((c) => `x_${c + 1}`).join(', ')
        : 'None'

    pushStep({
      stage: 'eigenspace',
      eigenvalueIndex: idx,
      title: `Row-Reduce (A − ${lambdaTag}I) to RREF`,
      expression: `Pivot variables: [${pivotStr}]  |  Free variables: [${freeStr}]`,
      explanation: `Reduced row echelon form isolates ${space.pivotColumns.length} pivot column${space.pivotColumns.length === 1 ? '' : 's'} and ${space.freeColumns.length} free parameter${space.freeColumns.length === 1 ? '' : 's'} spanning Null(A − ${lambdaTag}I).`,
      matrixDisplay: {
        label: `RREF(A − ${lambdaTag}I) =`,
        matrix: formatComplexMatrixForDisplay(space.rrefMatrix),
      },
      highlights: space.pivotColumns.map((col, row) => ({
        row,
        col,
        tone: 'cyan',
      })),
    })

    // 11. Eigenvector & Multiplicity Analysis
    const vectorListStr =
      space.vectors.length > 0
        ? space.vectors
            .map(
              (vItem, vIdx) =>
                `v_${idx + 1},${vIdx + 1} = [${vItem.vector.map((c) => formatComplexNumber(c, 4)).join(', ')}]ᵀ`
            )
            .join(' ;  ')
        : 'No reliable eigenvector basis could be isolated'

    const multComparison = space.isDefective
      ? `Defective eigenspace: geometric multiplicity m_g = ${space.geometricMultiplicity} < algebraic multiplicity m_a = ${space.algebraicMultiplicity}.`
      : `Full eigenspace: geometric multiplicity m_g = ${space.geometricMultiplicity} equals algebraic multiplicity m_a = ${space.algebraicMultiplicity}.`

    pushStep({
      stage: 'eigenspace',
      eigenvalueIndex: idx,
      title: `Eigenspace Basis & Multiplicity for ${lambdaTag}`,
      expression: vectorListStr,
      explanation: `Setting each free variable to 1 (with leading positive real normalization) gives basis vector(s) of E_{${lambdaTag}}. ${multComparison}`,
      matrixDisplay:
        space.vectors.length > 0
          ? {
              label: `v_${idx + 1} =`,
              matrix: formatVectorColumn(space.vectors[0].vector),
            }
          : null,
      highlights: null,
    })

    // 12. Residual verification Av - λv
    const resText = Number.isFinite(space.maxRelResidual)
      ? `max ||Av − ${lambdaTag}v||_rel = ${space.maxRelResidual.toExponential(3)}`
      : 'Residual verification undetermined'

    pushStep({
      stage: 'eigenspace',
      eigenvalueIndex: idx,
      title: `Verify Eigenpair Residual Av − ${lambdaTag}v`,
      expression: resText,
      explanation:
        space.spaceStatus === 'reliable'
          ? 'Computed eigenpair(s) satisfy Av − λv = 0 within IEEE-754 floating-point machine tolerance.'
          : 'Elevated numerical residual detected; inspect finite-precision conditioning and multiplicity sensitivity carefully.',
      matrixDisplay: null,
      highlights: null,
    })
  })

  return {
    steps,
    polynomialText: polyText,
    totalSteps: steps.length,
  }
}

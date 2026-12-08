# DeterNova — Project Architecture & Context

## 1. Overview
DeterNova is a pure-JavaScript, interactive Linear Algebra learning studio built on React 19, Vite 8, and custom SVG/CSS engines without external UI, math, or WebGL libraries.

**Visual System:** `Black (#080808)` × `Graphite (#101010 / #171717 / #202020)` × `Electric Cyan (#22D3EE)` × `Amber (#F59E0B)`, with `Green (#22C55E)` for verified success and `Coral (#FB7185)` for errors/warnings.

---

## 2. Six-Module Architecture

| Order | Module ID | Title | Shape Scope | Math Mode | Visualize Mode |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `01` | `determinants` | Determinants | Square `1×1..6×6` | LU & Cofactor derivations (`det(A)` via scaled mantissa/exp2) | 2D area parallelogram & 3D parallelepiped (`geometry3D.js`) |
| `02` | `rank` | Matrix Rank | Any `1×1..6×6` (square or rectangular) | REF / RREF step-by-step Gauss-Jordan, pivot/free cols, Rank-Nullity | 2D & 3D column-space collapse (`volume`, `plane`, `line`, `origin`) |
| `03` | `eigen` | Eigenvalues & Eigenvectors | Square `1×1..3×3` (`4×4..6×6` gated) | Characteristic polynomial, quadratic & cubic/Jacobi roots, complex RREF eigenvectors & `Av − λv` residual | Real eigenspace rays & scaling (`λ < 0` reversal) + 3D real invariant plane for complex pairs |
| `04` | `diagonalization` | Diagonalization | Square `1×1..3×3` (`4×4..6×6` gated) | `A = P D P⁻¹` over `ℝ` vs `ℂ`, defective Jordan check, reconstruction residual `PDP⁻¹ − A` | Coordinate change `x = Py → Dy → PDP⁻¹x` (refuses fake bases when complex-only/defective) |
| `05` | `quadraticForms` | Quadratic Forms | Square `1×1..3×3` (`4×4..6×6` gated) | Symmetrization `A_s = ½(A + Aᵀ)`, Gram-Schmidt orthonormal `P`, inertia `(n₊, n₋, n₀)`, definiteness | 2D conic level curves & asymptotes; 3D ellipsoids, hyperboloids, cylinders & principal axes |
| `06` | `toolkit` | Matrix Toolkit | `1×1..6×6` (per-op shape rules) | All 10 operations: Transpose (`Aᵀ`), Add (`A + B`), Subtract (`A − B`), Multiply (`A · B`), Scalar Multiply (`kA`), Inverse (`A⁻¹`), Trace (`tr(A)`), Determinant (`det(A)`), Minors & Cofactors, and Classical Adjugate (`adj(A) = Cᵀ`) | Side-by-side 2D/3D comparative transform preview for compatible `2×2`/`3×3` matrix outputs |

---

## 3. Shared Canonical Matrix State Rules
- Centralized in [`StudioContext.jsx`](src/state/StudioContext.jsx) + [`studioReducer.js`](src/state/studioReducer.js) + [`studioConfig.js`](src/state/studioConfig.js).
- Canonical numeric `state.matrix` is separated from user text `state.draftMatrix` and `state.cellErrors`.
- **`computableMatrix` Safety Gate:** `computableMatrix` becomes `null` whenever any draft cell is empty, incomplete, or invalid—preventing any module from running on stale values.
- **Strict `SET_MATRIX` Canonical Validation:**
  - Accepts non-empty `1×1..6×6` rectangular matrices with equal row lengths and finite numeric entries.
  - Rejects ragged, oversized (`> 6`), empty, non-numeric, or non-finite (`NaN` / `Infinity`) payloads strictly—preserving the previous canonical state reference unchanged without truncating, padding, or substituting zeroes.
  - Valid payloads update `dimensions`, `sizePreset`, `matrix`, `draftMatrix`, and `cellErrors` atomically and switch `mode` to `'math'` if outside `2×2`/`3×3`.
- **Immutability & Cross-Module Sync:**
  - Switching between modules (`SET_MODULE`) or between `'visualize'` and `'math'` modes (`SET_MODE`) preserves `state.matrix` intact.
  - Pure engines in `src/math/*` never mutate canonical inputs.
  - Secondary operands (`B`, scalar `k` in Matrix Toolkit) reside locally in component state so binary exploration never alters `A`.
  - Applied confirmation in Matrix Toolkit uses input/output signatures (`appliedRecord`) so edits to `A`, `B`, `k`, or operation selection immediately clear prior confirmation state.

---

## 4. Numerical Honesty & Engine Conventions
- Internal calculations execute on raw IEEE-754 double-precision floating-point values; display formatting (`numberFormat.js`) stays strictly separated in presentation and derivation steps.
- Never silently zeros small nonzero pivots (`diag(1, 1e-16)` remains full rank and non-singular).
- Power-of-2 exponent rescaling (`eigenvalues.js`) prevents spurious overflow/underflow at `1e±200` scales without altering IEEE-754 mantissa bits.
- Matrix Toolkit residual verification uses true matrix infinity norms (`||R||_∞ = max_i ∑_j |R_{ij}|`) via `getInfNorm()` for both `A · A⁻¹ − I` and `A · adj(A) − det(A)·I`.
- Distinguish clearly across `'reliable'`, `'uncertain'` (cancellation / near-zero / close-spaced sensitivity), `'numerical-failure'` (overflow / ill-conditioning), and `'unsupported'` (`4×4..6×6` eigen-family or rectangular square-only modules).

---

## 5. Geometry Data Contracts (`src/visualization/geometry3D.js`)
`projectScene3D(matrix, cameraInput, viewport)` returns:
- `origin`: `{ sx, sy, depth, cam }`
- `axes`: `{ id, label, color, neg: { sx, sy }, pos: { sx, sy }, labelPos: { sx, sy }, dirVec }[]`
- `gridLines`: `{ id, x1, y1, x2, y2, isMajor }[]` *(flat coordinates)*
- `unitEdges` & `transformedEdges`: `{ id, x1, y1, x2, y2, avgDepth }[]` *(flat coordinates)*
- `faces`: `{ id, shadeIndex, indices, pointsAttr, avgDepth, isFrontFacing, lightIntensity, isDegenerate }[]`
- `ticks`, `basisItems`, `vertexLabels`, `projectPoint`, `axisExtent`, `tickStep`, `isNormalized`.

All 3D scene components (`DeterminantsVisual3D`, `Rank3DScene`, `Eigen3DScene`, `Diag3DScene`, `Quadratic3DScene`, and `MatrixToolkitVisual`) consume these exact flat coordinates and clean up wheel listeners on unmount.

---

## 6. Error Boundary & Recovery Behavior
- [`ModuleErrorBoundary.jsx`](src/components/common/ModuleErrorBoundary.jsx) wraps the active module viewport inside [`ModuleWorkspaceStage.jsx`](src/components/workspace/ModuleWorkspaceStage.jsx).
- **Scoped Containment:** A visualization or rendering fault does not crash the workspace header, sidebar, or matrix editor, nor does it lose canonical matrix state.
- **Recovery:** Resets automatically on `key` change (module switch, mode switch, or resize), provides explicit **Retry Module** and **Switch to Mathematical Mode** buttons, logs diagnostics in dev (`import.meta.env.DEV`), and hides stack traces from end users.

---

## 7. Test Coverage, Verification & Known Limitations
- **Automated Test Scope (`npm test`):** Node.js native test runner verifies all pure mathematical engines, 2D/3D geometry contracts, `studioReducer` invariants, and pure `errorBoundaryState.js` transition logic.
- **DOM / Lifecycle Scope:** The current test setup does not mount `.jsx` React components in a headless DOM (no JSDOM/React Testing Library); full React `componentDidCatch` crash-recovery DOM mounting requires browser/component-DOM testing.
- **Mathematical Limitations:**
  1. **Iterative Eigensolvers (`4×4..6×6`)**: Eigenvalues, Diagonalization, and Quadratic Forms support `1×1..3×3`; `4×4..6×6` require iterative QR/QZ algorithms planned for future expansion.
  2. **Real Scalar Field**: Canonical matrices and Matrix Toolkit operands are real-valued (`ℝ^{m×n}`); complex eigenbases exist inside Eigenvalues & Diagonalization over `ℂ`, and Matrix Toolkit adjugate strictly denotes classical real adjugate `Cᵀ` rather than conjugate transpose `A*`.
  3. **Dense Non-Symmetric Repeated Roots**: Non-symmetric `3×3` defective Jordan blocks under perturbation have $O(\varepsilon^{1/m})$ root sensitivity and are surfaced as numerically uncertain when residuals rise.

---

## 8. Commands & Future Expansion
- **Tests:** `npm test` (`node --test tests/*.test.mjs`)
- **Lint:** `npm run lint` (`oxlint`)
- **Build:** `npm run build` (`vite build`)

**Next Expansion Areas:**
- Dedicated UI/UX polish, typography hierarchy, and on-demand animated mathematical storytelling (Replay Animation / guided intros).
- Code-splitting large Vite visualization chunks via lazy module imports if bundle size reduction is desired.
- Iterative Hessenberg-QR solver to extend Eigenvalues, Diagonalization, and Quadratic Forms to `4×4–6×6`.

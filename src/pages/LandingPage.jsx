import { GlowingButton } from '../components/common/GlowingButton.jsx'
import {
  DeterNovaMark,
  HeroVectorArtwork,
  ModuleIcon,
} from '../visualization/VectorGlyphs.jsx'
import './LandingPage.css'

const MATHEMATICAL_MODULES = [
  {
    id: 'determinants',
    title: 'Determinants',
    scope: '2×2 & 3×3 Visual · n×n Math',
    description:
      'Observe signed area and volume scaling in real time alongside full cofactor expansion and minor breakdowns.',
    formula: 'det(A) = Σ (-1)^(i+j) a_ij M_ij',
    tag: 'Orientation',
  },
  {
    id: 'rank',
    title: 'Matrix Rank',
    scope: '2×2 & 3×3 Visual · m×n Math',
    description:
      'Trace Gaussian elimination to RREF step by step while visualizing column-space dimension and nullspace collapse.',
    formula: 'rank(A) + nullity(A) = n',
    tag: 'Subspaces',
  },
  {
    id: 'eigen',
    title: 'Eigenvalues & Eigenvectors',
    scope: '2×2 & 3×3 Visual · n×n Math',
    description:
      'Locate invariant directions where Av stays collinear with v, complete with characteristic polynomial roots.',
    formula: 'det(A - λI) = 0',
    tag: 'Spectra',
  },
  {
    id: 'diagonalization',
    title: 'Diagonalization',
    scope: '2×2 & 3×3 Visual · n×n Math',
    description:
      'Decompose transformations into eigenbasis alignment, axis-aligned scaling, and restoration—or diagnose defective cases.',
    formula: 'A = P D P⁻¹',
    tag: 'Factorization',
  },
  {
    id: 'quadraticForms',
    title: 'Quadratic Forms',
    scope: '2×2 & 3×3 Visual · n×n Math',
    description:
      'Analyze definiteness and principal axes strictly through the symmetric part A_s = ½(A + Aᵀ) with conic level curves.',
    formula: 'Q(x) = xᵀ A_s x',
    tag: 'Symmetry',
  },
  {
    id: 'toolkit',
    title: 'Matrix Toolkit',
    scope: '2×2 & 3×3 Visual · m×n Math',
    description:
      'Compute inverses, adjugates, powers, products, and linear systems Ax = b from a single unified matrix workspace.',
    formula: '[A | I] → [I | A⁻¹]',
    tag: 'Operations',
  },
]

function ArrowRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.25 8H12.75M12.75 8L8.75 4M12.75 8L8.75 12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function LandingPage({ onLaunchStudio }) {
  return (
    <div className="dn-landing">
      <header className="dn-navbar">
        <div className="dn-container dn-navbar-inner">
          <a href="#top" className="dn-brand" aria-label="DeterNova home">
            <DeterNovaMark size={34} />
            <span className="dn-brand__title">DeterNova</span>
            <span className="dn-brand__tag">STUDIO v1</span>
          </a>

          <nav className="dn-nav-links" aria-label="Primary sections">
            <a href="#architecture" className="dn-nav-link">
              Dual-Mode Engine
            </a>
            <a href="#modules" className="dn-nav-link">
              Modules
            </a>
          </nav>

          <div className="dn-nav-actions">
            <GlowingButton
              size="sm"
              variant="secondary"
              onClick={onLaunchStudio}
              icon={<ArrowRightIcon />}
            >
              Launch Studio
            </GlowingButton>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="dn-hero">
          <div className="dn-container dn-hero-grid">
            <div className="dn-hero__copy dn-animate-in">
              <span className="dn-badge">
                <span className="dn-dot-live" aria-hidden="true" />
                INTERACTIVE LINEAR ALGEBRA PLATFORM
              </span>

              <h1 className="dn-hero__title">
                See the{' '}
                <span className="dn-gradient-text">Geometry</span> Inside Every Matrix.
              </h1>

              <p className="dn-hero__lead">
                DeterNova pairs real-time 2×2 and 3×3 vector-space transformations with
                an arbitrary-dimension symbolic and numerical engine—keeping your live
                matrix synchronized across visual intuition and formal mathematical proof.
              </p>

              <div className="dn-hero__cta-row">
                <GlowingButton
                  size="lg"
                  variant="primary"
                  onClick={onLaunchStudio}
                  icon={<ArrowRightIcon />}
                >
                  Launch Studio
                </GlowingButton>

                <GlowingButton size="lg" variant="secondary" href="#modules">
                  Explore 6 Modules
                </GlowingButton>
              </div>

              <div className="dn-hero__telemetry">
                <div className="dn-telemetry-item">
                  <span className="dn-telemetry-item__value">2×2 &amp; 3×3</span>
                  <span className="dn-telemetry-item__label">
                    Interactive geometric stage
                  </span>
                </div>
                <div className="dn-telemetry-item">
                  <span className="dn-telemetry-item__value">Arbitrary m×n</span>
                  <span className="dn-telemetry-item__label">
                    Full Mathematical Mode scope
                  </span>
                </div>
                <div className="dn-telemetry-item">
                  <span className="dn-telemetry-item__value">6 Modules</span>
                  <span className="dn-telemetry-item__label">
                    Unified live matrix state
                  </span>
                </div>
              </div>
            </div>

            <div className="dn-glass-elevated dn-luminous-card dn-viewport-frame">
              <div className="dn-viewport-frame__chrome">
                <div className="dn-viewport-frame__dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="dn-viewport-frame__title">
                  VECTOR SPACE · T : ℝ² → ℝ²
                </span>
                <span className="dn-badge dn-badge--violet">EIGEN-LOCK</span>
              </div>

              <div className="dn-viewport-frame__canvas">
                <HeroVectorArtwork />
              </div>

              <div className="dn-viewport-frame__footer">
                <div className="dn-viewport-legend">
                  <span className="dn-legend-chip">
                    <span className="dn-legend-swatch dn-legend-swatch--cyan" />
                    A ê₁ / Eigenspace
                  </span>
                  <span className="dn-legend-chip">
                    <span className="dn-legend-swatch dn-legend-swatch--violet" />
                    A ê₂ / Basis Warp
                  </span>
                </div>
                <span>det(A) &gt; 0 · Orientation Preserved</span>
              </div>
            </div>
          </div>
        </section>

        <div className="dn-container">
          <hr className="dn-divider-glow" />
        </div>

        {/* Dual-Mode Architecture Highlight */}
        <section id="architecture" className="dn-section">
          <div className="dn-container">
            <div className="dn-section-header">
              <span className="dn-badge dn-badge--violet">DUAL-MODE ARCHITECTURE</span>
              <h2>One Matrix State. Two Complementary Lenses.</h2>
              <p>
                Edit your matrix once and inspect it through interactive geometry or
                rigorous step-by-step algebraic derivations without ever losing context.
              </p>
            </div>

            <div className="dn-dual-grid">
              <article className="dn-glass dn-luminous-card dn-mode-card">
                <div className="dn-mode-card__top">
                  <h3>Visualize Mode</h3>
                  <span className="dn-badge">2×2 &amp; 3×3</span>
                </div>
                <p>
                  Scrub continuously from the identity space I to your transformation A.
                  Inspect warped coordinate grids, basis vectors, area/volume scaling,
                  invariant eigenspaces, and symmetric conic contours.
                </p>
                <div className="dn-mode-card__meta">
                  <span className="dn-meta-pill">Non-destructive t ∈ [0, 1]</span>
                  <span className="dn-meta-pill">2D Pan/Zoom · 3D Orbit</span>
                </div>
              </article>

              <article className="dn-glass dn-luminous-card dn-mode-card">
                <div className="dn-mode-card__top">
                  <h3>Mathematical Mode</h3>
                  <span className="dn-badge dn-badge--violet">Arbitrary m×n</span>
                </div>
                <p>
                  Examine exact cofactor expansions, RREF row-operation logs,
                  characteristic polynomials, P D P⁻¹ factorizations, and symmetric-part
                  quadratic form diagnostics across rectangular and higher-order matrices.
                </p>
                <div className="dn-mode-card__meta">
                  <span className="dn-meta-pill">Step-by-step traces</span>
                  <span className="dn-meta-pill">Pure calculation engine</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Six Mathematical Modules */}
        <section id="modules" className="dn-section">
          <div className="dn-container">
            <div className="dn-section-header">
              <span className="dn-badge">CORE CURRICULUM</span>
              <h2>Six Integrated Linear Algebra Modules</h2>
              <p>
                Every module reads directly from your active matrix and probe vector,
                bridging geometric behavior with formal linear algebra structure.
              </p>
            </div>

            <div className="dn-modules-grid">
              {MATHEMATICAL_MODULES.map((mod) => (
                <article
                  key={mod.id}
                  className="dn-glass dn-luminous-card dn-module-card"
                >
                  <div className="dn-module-card__head">
                    <div className="dn-module-card__icon">
                      <ModuleIcon id={mod.id} size={22} />
                    </div>
                    <span className="dn-module-card__scope">{mod.scope}</span>
                  </div>

                  <h3>{mod.title}</h3>
                  <p>{mod.description}</p>

                  <div className="dn-module-card__formula">
                    <span>{mod.formula}</span>
                    <span>{mod.tag}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="dn-section">
          <div className="dn-container">
            <div className="dn-glass-elevated dn-luminous-card dn-launch-banner">
              <div className="dn-launch-banner__copy">
                <span className="dn-badge">READY TO EXPLORE</span>
                <h2>Step Inside the DeterNova Workspace</h2>
                <p>
                  Choose 2×2 planar space, 3×3 spatial transformations, or custom m×n
                  dimensions to begin analyzing matrices interactively.
                </p>
              </div>

              <GlowingButton
                size="lg"
                variant="primary"
                onClick={onLaunchStudio}
                icon={<ArrowRightIcon />}
              >
                Launch Studio
              </GlowingButton>
            </div>
          </div>
        </section>
      </main>

      <footer className="dn-footer">
        <div className="dn-container dn-footer__inner">
          <span className="dn-mono">DeterNova · Interactive Linear Algebra Studio</span>
          <span>React 19 · Vite · Pure SVG &amp; Custom CSS Architecture</span>
        </div>
      </footer>
    </div>
  )
}

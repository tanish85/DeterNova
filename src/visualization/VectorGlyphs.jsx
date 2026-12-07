export function DeterNovaMark({ size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dn-mark-grad" x1="4" y1="36" x2="36" y2="4" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="55%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id="dn-mark-fill" x1="8" y1="30" x2="32" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        fill="#081028"
        stroke="url(#dn-mark-grad)"
        strokeOpacity="0.55"
        strokeWidth="1.25"
      />
      {/* Determinant parallelogram illustration */}
      <polygon
        points="11,29 22,25 29,11 18,15"
        fill="url(#dn-mark-fill)"
        stroke="url(#dn-mark-grad)"
        strokeWidth="1.2"
      />
      {/* Basis / eigenvector rays */}
      <path
        d="M11 29L29 11M29 11H23.5M29 11V16.5"
        stroke="#67e8f9"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 29L22 25M22 25L18.5 22.5M22 25L19.5 28.5"
        stroke="#c084fc"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="29" r="2.2" fill="#eef4ff" />
    </svg>
  )
}

export function HeroVectorArtwork() {
  return (
    <svg
      viewBox="0 0 560 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustration of a linear transformation warping a coordinate lattice, determinant parallelogram, and invariant eigenvector ray"
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      <defs>
        <radialGradient id="hero-ambient" cx="52%" cy="48%" r="55%">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.22" />
          <stop offset="52%" stopColor="#a855f7" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#050814" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="hero-cyan-violet" x1="160" y1="310" x2="420" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>

        <linearGradient id="hero-area-fill" x1="210" y1="290" x2="395" y2="125" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0.22" />
        </linearGradient>

        <linearGradient id="hero-eigen-line" x1="90" y1="355" x2="470" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.08" />
          <stop offset="50%" stopColor="#c084fc" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.12" />
        </linearGradient>

        <filter id="glow-cyan" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id="glow-violet" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <marker id="arrow-cyan" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M1 1.5L10.5 6L1 10.5L3.3 6L1 1.5Z" fill="#67e8f9" />
        </marker>

        <marker id="arrow-violet" viewBox="0 0 12 12" refX="9" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M1 1.5L10.5 6L1 10.5L3.3 6L1 1.5Z" fill="#c084fc" />
        </marker>

        <marker id="arrow-slate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M1 1.5L8.5 5L1 8.5L2.8 5L1 1.5Z" fill="#94a3b8" />
        </marker>
      </defs>

      {/* Ambient atmospheric glow */}
      <rect width="560" height="440" rx="20" fill="url(#hero-ambient)" />

      {/* Reference Cartesian Grid (faint) */}
      <g stroke="#64748b" strokeOpacity="0.14" strokeWidth="1">
        <line x1="60" y1="60" x2="60" y2="380" />
        <line x1="120" y1="60" x2="120" y2="380" />
        <line x1="180" y1="60" x2="180" y2="380" />
        <line x1="240" y1="60" x2="240" y2="380" />
        <line x1="300" y1="60" x2="300" y2="380" />
        <line x1="360" y1="60" x2="360" y2="380" />
        <line x1="420" y1="60" x2="420" y2="380" />
        <line x1="480" y1="60" x2="480" y2="380" />

        <line x1="50" y1="80" x2="510" y2="80" />
        <line x1="50" y1="140" x2="510" y2="140" />
        <line x1="50" y1="200" x2="510" y2="200" />
        <line x1="50" y1="260" x2="510" y2="260" />
        <line x1="50" y1="320" x2="510" y2="320" />
        <line x1="50" y1="380" x2="510" y2="380" />
      </g>

      {/* Warped Transformed Lattice Lines */}
      <g stroke="url(#hero-cyan-violet)" strokeOpacity="0.22" strokeWidth="1.15">
        <line x1="95" y1="340" x2="445" y2="215" />
        <line x1="125" y1="275" x2="475" y2="150" />
        <line x1="155" y1="210" x2="505" y2="85" />
        <line x1="65" y1="405" x2="415" y2="280" />

        <line x1="135" y1="390" x2="280" y2="95" />
        <line x1="215" y1="362" x2="360" y2="67" />
        <line x1="295" y1="334" x2="440" y2="39" />
        <line x1="375" y1="306" x2="520" y2="11" />
      </g>

      {/* Principal Coordinate Axes */}
      <g stroke="#94a3b8" strokeOpacity="0.34" strokeWidth="1.25">
        <line x1="55" y1="290" x2="505" y2="290" />
        <line x1="215" y1="45" x2="215" y2="395" />
      </g>

      {/* Quadratic Form Level Ellipse Contour */}
      <ellipse
        cx="215"
        cy="290"
        rx="132"
        ry="56"
        transform="rotate(-24 215 290)"
        stroke="#22d3ee"
        strokeOpacity="0.34"
        strokeWidth="1.35"
        strokeDasharray="6 6"
        style={{ animation: 'dn-dash-flow 4s linear infinite' }}
      />
      <ellipse
        cx="215"
        cy="290"
        rx="88"
        ry="37"
        transform="rotate(-24 215 290)"
        stroke="#a855f7"
        strokeOpacity="0.32"
        strokeWidth="1.15"
      />

      {/* Invariant Eigenspace Ray */}
      <line
        x1="88"
        y1="358"
        x2="468"
        y2="82"
        stroke="url(#hero-eigen-line)"
        strokeWidth="1.6"
        strokeDasharray="5 5"
      />

      {/* Original Unit Square (ghost reference) */}
      <polygon
        points="215,290 295,290 295,210 215,210"
        fill="#94a3b8"
        fillOpacity="0.05"
        stroke="#94a3b8"
        strokeOpacity="0.36"
        strokeDasharray="4 4"
        strokeWidth="1.2"
      />

      {/* Transformed Determinant Parallelogram */}
      <polygon
        points="215,290 362,237 422,126 275,179"
        fill="url(#hero-area-fill)"
        stroke="url(#hero-cyan-violet)"
        strokeWidth="1.65"
        filter="url(#glow-cyan)"
      />

      {/* Unwarped Reference Unit Basis (ghost) */}
      <g opacity="0.55">
        <line
          x1="215"
          y1="290"
          x2="291"
          y2="290"
          stroke="#94a3b8"
          strokeWidth="1.5"
          markerEnd="url(#arrow-slate)"
        />
        <line
          x1="215"
          y1="290"
          x2="215"
          y2="214"
          stroke="#94a3b8"
          strokeWidth="1.5"
          markerEnd="url(#arrow-slate)"
        />
      </g>

      {/* Transformed Basis Vector T(e1) — Electric Cyan */}
      <g filter="url(#glow-cyan)">
        <line
          x1="215"
          y1="290"
          x2="357"
          y2="239"
          stroke="#67e8f9"
          strokeWidth="2.8"
          strokeLinecap="round"
          markerEnd="url(#arrow-cyan)"
        />
      </g>

      {/* Transformed Basis Vector T(e2) — Electric Violet */}
      <g filter="url(#glow-violet)">
        <line
          x1="215"
          y1="290"
          x2="273"
          y2="183"
          stroke="#c084fc"
          strokeWidth="2.8"
          strokeLinecap="round"
          markerEnd="url(#arrow-violet)"
        />
      </g>

      {/* Scaled Eigenvector Av along Eigenspace */}
      <g filter="url(#glow-cyan)">
        <line
          x1="215"
          y1="290"
          x2="416"
          y2="128"
          stroke="#22d3ee"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeDasharray="2 0"
          markerEnd="url(#arrow-cyan)"
        />
      </g>

      {/* Origin & Key Lattice Vertices */}
      <circle cx="215" cy="290" r="5" fill="#eef4ff" stroke="#22d3ee" strokeWidth="2" />
      <circle cx="422" cy="126" r="3.8" fill="#67e8f9" filter="url(#glow-cyan)" />

      {/* Crisp Scientific Callouts */}
      <g fontFamily="JetBrains Mono, monospace" fontSize="11.5">
        <g transform="translate(362, 246)">
          <rect x="0" y="-13" width="54" height="20" rx="6" fill="#070e24" fillOpacity="0.9" stroke="#22d3ee" strokeOpacity="0.45" />
          <text x="27" y="1" textAnchor="middle" fill="#67e8f9">A ê₁</text>
        </g>

        <g transform="translate(216, 160)">
          <rect x="0" y="-13" width="54" height="20" rx="6" fill="#070e24" fillOpacity="0.9" stroke="#a855f7" strokeOpacity="0.48" />
          <text x="27" y="1" textAnchor="middle" fill="#d8b4fe">A ê₂</text>
        </g>

        <g transform="translate(415, 97)">
          <rect x="0" y="-13" width="84" height="22" rx="6" fill="#070e24" fillOpacity="0.92" stroke="#67e8f9" strokeOpacity="0.5" />
          <text x="42" y="2" textAnchor="middle" fill="#eef4ff">Av = λv</text>
        </g>

        <g transform="translate(292, 200)">
          <text x="0" y="0" fill="#eef4ff" fillOpacity="0.88" fontSize="11">det(A) Area</text>
        </g>
      </g>
    </svg>
  )
}

export function ModuleIcon({ id, size = 22 }) {
  const shared = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    'aria-hidden': true,
  }

  switch (id) {
    case 'determinants':
      return (
        <svg {...shared}>
          <polygon
            points="4,18 14,18 20,6 10,6"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M4 18L10 6M4 18H14" stroke="#67e8f9" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      )
    case 'rank':
      return (
        <svg {...shared}>
          <path d="M4 6H20M4 12H15M4 18H9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="19" cy="12" r="2" fill="#c084fc" />
          <circle cx="13" cy="18" r="2" fill="#67e8f9" />
        </svg>
      )
    case 'eigen':
      return (
        <svg {...shared}>
          <line x1="4" y1="20" x2="20" y2="4" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="2.5 2.5" />
          <path d="M4 20L15 9M15 9H10.5M15 9V13.5" stroke="#67e8f9" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15 9L19 5" stroke="#c084fc" strokeWidth="1.85" strokeLinecap="round" />
        </svg>
      )
    case 'diagonalization':
      return (
        <svg {...shared}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="3" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" />
          <circle cx="8" cy="8.5" r="1.5" fill="#67e8f9" />
          <circle cx="12" cy="12" r="1.5" fill="#eef4ff" />
          <circle cx="16" cy="15.5" r="1.5" fill="#c084fc" />
        </svg>
      )
    case 'quadraticForms':
      return (
        <svg {...shared}>
          <ellipse cx="12" cy="12" rx="8.5" ry="4.5" transform="rotate(-25 12 12)" stroke="#67e8f9" strokeWidth="1.65" />
          <ellipse cx="12" cy="12" rx="4.5" ry="2.4" transform="rotate(-25 12 12)" stroke="#c084fc" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="1.4" fill="#eef4ff" />
        </svg>
      )
    case 'toolkit':
    default:
      return (
        <svg {...shared}>
          <path d="M7 4H5V20H7M17 4H19V20H17" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="9.5" cy="9.5" r="1.35" fill="#67e8f9" />
          <circle cx="14.5" cy="9.5" r="1.35" fill="#c084fc" />
          <circle cx="9.5" cy="14.5" r="1.35" fill="#c084fc" />
          <circle cx="14.5" cy="14.5" r="1.35" fill="#67e8f9" />
        </svg>
      )
  }
}

import { useState } from 'react'
import { LandingPage } from './pages/LandingPage.jsx'

function App() {
  const [studioQueued, setStudioQueued] = useState(false)

  const handleLaunchStudio = () => {
    setStudioQueued(true)
  }

  return (
    <>
      <LandingPage onLaunchStudio={handleLaunchStudio} />

      {studioQueued && (
        <aside
          className="dn-glass-elevated dn-studio-notice"
          role="status"
          aria-live="polite"
        >
          <div className="dn-studio-notice__body">
            <span className="dn-studio-notice__title">
              Studio Entry Armed — Phase 1A
            </span>
            <span className="dn-studio-notice__text">
              Dimension Selection (2×2, 3×3 &amp; custom m×n) and the Workspace
              shell will connect here in the next implementation phase.
            </span>
          </div>
          <button
            type="button"
            className="dn-studio-notice__close"
            onClick={() => setStudioQueued(false)}
            aria-label="Dismiss notice"
          >
            ×
          </button>
        </aside>
      )}
    </>
  )
}

export default App

import { DeterNovaMark } from '../../visualization/VectorGlyphs.jsx'
import { GlowingButton } from '../common/GlowingButton.jsx'
import { ModeToggle } from '../common/ModeToggle.jsx'
import './WorkspaceHeader.css'

function MenuIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M2.5 4.5H15.5M2.5 9H15.5M2.5 13.5H15.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function WorkspaceHeader({
  dimensions,
  capabilities,
  mode,
  onModeChange,
  onOpenSizeSelect,
  onNavigateHome,
  onToggleSidebar,
}) {
  const visualTag = capabilities.is2DVisual
    ? '2D'
    : capabilities.is3DVisual
      ? '3D'
      : '—'

  return (
    <header className="dn-ws-header">
      <div className="dn-ws-header__left">
        <button
          type="button"
          className="dn-ws-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Open module sidebar"
        >
          <MenuIcon />
        </button>

        <button
          type="button"
          className="dn-ws-brand"
          onClick={onNavigateHome}
          title="Return to DeterNova Landing Page"
        >
          <DeterNovaMark size={30} />
          <span className="dn-ws-brand__name">DeterNova</span>
        </button>

        <button
          type="button"
          className="dn-ws-size-pill"
          onClick={onOpenSizeSelect}
          title="Change matrix dimensions"
        >
          <span>
            {dimensions.rows}×{dimensions.cols}
          </span>
          <span className="dn-ws-size-pill__action">Change Size</span>
        </button>
      </div>

      <div className="dn-ws-header__right">
        <ModeToggle
          mode={mode}
          onChange={onModeChange}
          canVisualize={capabilities.canVisualize}
          visualTag={visualTag}
        />

        <GlowingButton size="sm" variant="ghost" onClick={onNavigateHome}>
          Home
        </GlowingButton>
      </div>
    </header>
  )
}

import { MODULE_DEFINITIONS } from '../../state/studioConfig.js'
import { ModuleIcon } from '../../visualization/VectorGlyphs.jsx'
import { GlowingButton } from '../common/GlowingButton.jsx'
import './ModuleSidebar.css'

export function ModuleSidebar({
  activeModule,
  onSelectModule,
  dimensions,
  capabilities,
  isOpen,
  onClose,
  onOpenSizeSelect,
}) {
  return (
    <>
      <div
        className={['dn-sidebar-backdrop', isOpen ? 'is-open' : '']
          .filter(Boolean)
          .join(' ')}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={['dn-sidebar', isOpen ? 'is-open' : '']
          .filter(Boolean)
          .join(' ')}
        aria-label="Mathematical modules"
      >
        <div className="dn-sidebar__head">
          <span className="dn-sidebar__eyebrow">Modules · 01–06</span>
          <button
            type="button"
            className="dn-sidebar__close"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>

        <nav className="dn-sidebar__nav">
          {MODULE_DEFINITIONS.map((mod) => {
            const isActive = mod.id === activeModule
            const scopeNote =
              mod.requiresSquare && !capabilities.isSquare
                ? 'Requires Square n×n'
                : mod.formula

            return (
              <button
                key={mod.id}
                type="button"
                className={[
                  'dn-sidebar__item',
                  isActive ? 'is-active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectModule(mod.id)
                  onClose()
                }}
              >
                <span className="dn-sidebar__icon">
                  <ModuleIcon id={mod.id} size={18} />
                </span>

                <span className="dn-sidebar__meta">
                  <span className="dn-sidebar__title">{mod.shortTitle}</span>
                  <span className="dn-sidebar__sub">
                    {mod.order} · {scopeNote}
                  </span>
                </span>
              </button>
            )
          })}
        </nav>

        <div className="dn-sidebar__footer">
          <span className="dn-sidebar__footer-label">
            Active Space · {dimensions.rows}×{dimensions.cols}
          </span>
          <p className="dn-sidebar__footer-value">
            {capabilities.canVisualize
              ? `${capabilities.visualLabel} and full Mathematical Mode active.`
              : 'Custom dimension active. Mathematical Mode is enabled; visualization supports 2×2 & 3×3.'}
          </p>
          <GlowingButton
            size="sm"
            variant="secondary"
            fullWidth
            onClick={() => {
              onClose()
              onOpenSizeSelect()
            }}
          >
            Configure Dimensions
          </GlowingButton>
        </div>
      </aside>
    </>
  )
}

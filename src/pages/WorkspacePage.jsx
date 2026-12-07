import { useState } from 'react'
import { MatrixOverviewPanel } from '../components/workspace/MatrixOverviewPanel.jsx'
import { ModuleSidebar } from '../components/workspace/ModuleSidebar.jsx'
import { ModuleWorkspaceStage } from '../components/workspace/ModuleWorkspaceStage.jsx'
import { WorkspaceHeader } from '../components/workspace/WorkspaceHeader.jsx'
import { MODULE_DEFINITIONS } from '../state/studioConfig.js'
import { useStudio } from '../state/useStudio.js'
import './WorkspacePage.css'

export function WorkspacePage() {
  const {
    state,
    capabilities,
    navigateTo,
    setActiveModule,
    setMode,
  } = useStudio()

  const [sidebarOpen, setSidebarOpen] = useState(false)

  const activeModuleDef =
    MODULE_DEFINITIONS.find((m) => m.id === state.activeModule) ||
    MODULE_DEFINITIONS[0]

  return (
    <div className="dn-workspace">
      <WorkspaceHeader
        dimensions={state.dimensions}
        capabilities={capabilities}
        mode={state.mode}
        onModeChange={setMode}
        onOpenSizeSelect={() => navigateTo('size-select')}
        onNavigateHome={() => navigateTo('landing')}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      <div className="dn-workspace__body">
        <ModuleSidebar
          activeModule={state.activeModule}
          onSelectModule={setActiveModule}
          dimensions={state.dimensions}
          capabilities={capabilities}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onOpenSizeSelect={() => navigateTo('size-select')}
        />

        <main className="dn-workspace__main">
          <MatrixOverviewPanel
            matrix={state.matrix}
            dimensions={state.dimensions}
            capabilities={capabilities}
            activeModuleDef={activeModuleDef}
            mode={state.mode}
          />

          <ModuleWorkspaceStage
            activeModuleDef={activeModuleDef}
            dimensions={state.dimensions}
            capabilities={capabilities}
            mode={state.mode}
            onSwitchToMath={() => setMode('math')}
            onOpenSizeSelect={() => navigateTo('size-select')}
          />
        </main>
      </div>
    </div>
  )
}

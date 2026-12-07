import { LandingPage } from './pages/LandingPage.jsx'
import { SizeSelectionPage } from './pages/SizeSelectionPage.jsx'
import { WorkspacePage } from './pages/WorkspacePage.jsx'
import { StudioProvider } from './state/StudioContext.jsx'
import { useStudio } from './state/useStudio.js'

function AppRouter() {
  const {
    state,
    navigateTo,
    enterWorkspaceWithSize,
  } = useStudio()

  if (state.view === 'size-select') {
    return (
      <SizeSelectionPage
        initialPreset={state.sizePreset}
        initialDimensions={state.dimensions}
        onBack={() => navigateTo('landing')}
        onContinue={({ rows, cols, preset }) =>
          enterWorkspaceWithSize({ rows, cols, preset })
        }
      />
    )
  }

  if (state.view === 'workspace') {
    return <WorkspacePage />
  }

  return <LandingPage onLaunchStudio={() => navigateTo('size-select')} />
}

function App() {
  return (
    <StudioProvider>
      <AppRouter />
    </StudioProvider>
  )
}

export default App

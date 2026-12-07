import { useMemo, useReducer } from 'react'
import { getDimensionCapabilities } from './studioConfig.js'
import { StudioContext } from './studioContextInstance.js'
import { initialStudioState, studioReducer } from './studioReducer.js'

export function StudioProvider({ children }) {
  const [state, dispatch] = useReducer(studioReducer, initialStudioState)

  const capabilities = useMemo(
    () => getDimensionCapabilities(state.dimensions),
    [state.dimensions]
  )

  const value = useMemo(
    () => ({
      state,
      capabilities,
      navigateTo: (view) => dispatch({ type: 'NAVIGATE', view }),
      enterWorkspaceWithSize: ({ rows, cols, preset }) =>
        dispatch({ type: 'ENTER_WORKSPACE_WITH_SIZE', rows, cols, preset }),
      setActiveModule: (moduleId) => dispatch({ type: 'SET_MODULE', moduleId }),
      setMode: (mode) => dispatch({ type: 'SET_MODE', mode }),
      resetPlaceholderMatrix: () =>
        dispatch({ type: 'RESET_PLACEHOLDER_MATRIX' }),
    }),
    [state, capabilities]
  )

  return (
    <StudioContext.Provider value={value}>{children}</StudioContext.Provider>
  )
}

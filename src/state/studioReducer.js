import {
  MAX_DIMENSION,
  MIN_DIMENSION,
  createPlaceholderMatrix,
  getDimensionCapabilities,
} from './studioConfig.js'

export const initialStudioState = {
  view: 'landing', // 'landing' | 'size-select' | 'workspace'
  sizePreset: '2x2', // '2x2' | '3x3' | 'custom'
  dimensions: { rows: 2, cols: 2 },
  matrix: createPlaceholderMatrix(2, 2),
  activeModule: 'determinants',
  mode: 'visualize', // 'visualize' | 'math'
}

function clampDim(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return MIN_DIMENSION
  return Math.max(MIN_DIMENSION, Math.min(MAX_DIMENSION, Math.round(num)))
}

export function studioReducer(state, action) {
  switch (action.type) {
    case 'NAVIGATE': {
      return {
        ...state,
        view: action.view,
      }
    }

    case 'ENTER_WORKSPACE_WITH_SIZE': {
      const rows = clampDim(action.rows)
      const cols = clampDim(action.cols)
      const capabilities = getDimensionCapabilities({ rows, cols })

      const dimensionsChanged =
        state.dimensions.rows !== rows || state.dimensions.cols !== cols

      return {
        ...state,
        view: 'workspace',
        sizePreset: action.preset || (capabilities.is2DVisual ? '2x2' : capabilities.is3DVisual ? '3x3' : 'custom'),
        dimensions: { rows, cols },
        matrix: dimensionsChanged
          ? createPlaceholderMatrix(rows, cols)
          : state.matrix,
        mode: capabilities.canVisualize ? state.mode : 'math',
      }
    }

    case 'SET_MODULE': {
      return {
        ...state,
        activeModule: action.moduleId,
      }
    }

    case 'SET_MODE': {
      return {
        ...state,
        mode: action.mode,
      }
    }

    case 'RESET_PLACEHOLDER_MATRIX': {
      return {
        ...state,
        matrix: createPlaceholderMatrix(
          state.dimensions.rows,
          state.dimensions.cols
        ),
      }
    }

    default:
      return state
  }
}

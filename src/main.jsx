import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'

import './styles/tokens.css'
import './styles/global.css'
import './styles/surfaces.css'
import './styles/layout.css'
import App from './App.jsx'
import './styles/polish.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>,
)
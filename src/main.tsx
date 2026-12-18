import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted mono font — local-first means no runtime requests to Google.
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import './styles/tokens.css'
import './styles/app.css'
import App from './app/App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

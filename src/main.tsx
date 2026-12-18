import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted mono font — local-first means no runtime requests to Google.
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
// Each component's styles sit next to it. They are all imported here, in one fixed
// order, because later files rely on winning ties against earlier ones: shared before
// components, tables after the preview, and the print rules last.
import './styles/tokens.css'
import './styles/base.css'
import './styles/shared.css'
import './app/App.css'
import './app/Sidebar.css'
import './features/vaults/VaultSwitcher.css'
import './app/TabBar.css'
import './app/StatusBar.css'
import './features/notes/BacklinksPanel.css'
import './features/search/QuickSwitcher.css'
import './features/notes/NoteView.css'
import './features/notes/MarkdownEditor.css'
import './features/notes/MarkdownPreview.css'
import './features/guide/GuideView.css'
import './features/notes/TableBlockView.css'
import './features/notes/PropertyPanel.css'
import './features/graph/GraphView.css'
import './features/settings/SettingsView.css'
import './features/ai/AssistantPanel.css'
import './features/export/ExportView.css'
import App from './app/App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

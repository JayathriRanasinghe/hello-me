import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import '@fontsource-variable/inter'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/600.css'
import './styles/index.css'
import { router } from './app/router'
import { SettingsPanel, startAppearance } from './settings'
import { SyncProvider } from './sync'

startAppearance()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SyncProvider>
      <RouterProvider router={router} />
      <SettingsPanel />
    </SyncProvider>
  </StrictMode>,
)

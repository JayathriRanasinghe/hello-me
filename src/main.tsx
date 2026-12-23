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
import { onLocalChange, requestPersistentStorage } from './data'
import { LockGate } from './lock'
import { SettingsPanel, StorageNotice, startAppearance, useSettingsPanel } from './settings'
import { SyncProvider } from './sync'
import { WelcomeGuide } from './welcome'

startAppearance()

// After the first thing is written, ask the browser to keep our storage instead of clearing it when space
// runs low (asking earlier, with nothing to protect, can show Firefox's prompt for no reason).
const stopWatching = onLocalChange(() => {
  stopWatching()
  void requestPersistentStorage()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LockGate>
      <SyncProvider>
        <RouterProvider router={router} />
        <SettingsPanel />
        <StorageNotice />
        <WelcomeGuide
          onStart={() => void router.navigate('/today')}
          onOpenSettings={() => useSettingsPanel.getState().show()}
        />
      </SyncProvider>
    </LockGate>
  </StrictMode>,
)

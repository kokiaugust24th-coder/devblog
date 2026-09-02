import { useState } from 'react'
import { Habitat } from './components/Habitat'
import { SettingsModal, TitleScreen } from './components/TitleScreen'
import { useGame } from './store'

export default function App() {
  const screen = useGame((s) => s.screen)
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <div className="app-shell">
      <div className="bg-stars" aria-hidden="true" />
      {screen === 'habitat' ? (
        <Habitat onSettings={() => setSettingsOpen(true)} />
      ) : (
        <TitleScreen onSettings={() => setSettingsOpen(true)} />
      )}
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}

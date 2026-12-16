import { useState } from 'react'
import './App.css'

type Screen = 'home' | 'booth'

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')

  if (screen === 'booth') {
    return (
      <main className="screen">
        <p>Camera coming in Phase 2</p>
        <button onClick={() => setScreen('home')}>Back</button>
      </main>
    )
  }

  return (
    <main className="screen">
      <h1>Jhalak Photobooth</h1>
      <p>Four photos. One strip.</p>
      <button onClick={() => setScreen('booth')}>Start</button>
    </main>
  )
}
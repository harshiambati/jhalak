import { useState } from 'react'
import './App.css'
import PhotoBooth from './PhotoBooth'

type Screen = 'home' | 'booth'

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')

  if (screen === 'booth') {
    return (
      <main className="screen">
        <PhotoBooth />
        <button onClick={() => setScreen('home')}>Back</button>
      </main>
    )
  }

  return (
    <main className="screen">
      <h1>Jhalak</h1>
      <p>A mobile photo booth</p>
      <button onClick={() => setScreen('booth')}>Start</button>
    </main>
  )
}
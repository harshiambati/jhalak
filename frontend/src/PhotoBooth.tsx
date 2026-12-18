import { useEffect, useRef, useState } from 'react'
import './PhotoBooth.css'
import { buildStrip } from './buildStrip'

const TOTAL_SHOTS = 4
const COUNTDOWN_SECONDS = 3
const FLASH_LEAD_MS = 500 // how long the screen stays white before the photo is taken
const PAUSE_MS = 800 

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms))

// ---- share and download helpers (not exported: only this file uses them) ----

// a readable file name, like jhalak-2026-12-17-1432.jpg
function makeFilename(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const time = `${pad(d.getHours())}${pad(d.getMinutes())}`
  return `jhalak-${date}-${time}.jpg`
}

// a File is a Blob with a name, and the share sheet needs a named file
function makeStripFile(blob: Blob): File {
  return new File([blob], makeFilename(), { type: 'image/jpeg' })
}

// ask the browser: can you share a file like this?
function canShareStrip(blob: Blob): boolean {
  if (typeof navigator.share !== 'function') return false
  if (typeof navigator.canShare !== 'function') return false
  return navigator.canShare({ files: [makeStripFile(blob)] })
}

async function shareStrip(blob: Blob): Promise<'shared' | 'cancelled'> {
  const file = makeStripFile(blob)
  try {
    await navigator.share({ files: [file], title: 'My photo strip' })
    return 'shared'
  } catch (err) {
    // closing the share sheet without choosing anything is not an error
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled'
    }
    throw err
  }
}

function downloadStrip(blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = makeFilename()
  document.body.appendChild(link)
  link.click()
  link.remove()
  // give the browser a moment to start the download before freeing the URL
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ---- the component ----

export default function PhotoBooth() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [shotCount, setShotCount] = useState(0)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [isShooting, setIsShooting] = useState(false)
  const [isBuilding, setIsBuilding] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [flash, setFlash] = useState(false)
  const [strip, setStrip] = useState<{ blob: Blob; url: string } | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const showCamera = shotCount < TOTAL_SHOTS
  const canShare = strip ? canShareStrip(strip.blob) : false

  // camera effect
  useEffect(() => {
    if (!showCamera) return

    let stream: MediaStream | null = null
    let cancelled = false

    const startCamera = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false,
        })
        if (cancelled) {
          // cleanup already ran while we were waiting, so stop this stream now
          s.getTracks().forEach((t) => t.stop())
          return
        }
        stream = s
        if (videoRef.current) videoRef.current.srcObject = s
        setCameraError(null)
      } catch (err) {
        console.error('Camera error:', err)
        if (!cancelled) {
          setCameraError('Camera is blocked or unavailable. Check your browser or phone settings.')
        }
      }
    }

    startCamera()

    return () => {
      cancelled = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [showCamera])

  // free the browser memory used by the strip's temporary URL when it's replaced or removed
  useEffect(() => {
    const url = strip?.url
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [strip])

  const snapFrame = (): string | null => {
    const video = videoRef.current
    if (!video || video.videoWidth === 0) return null

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // mirror so the saved photo matches the mirrored preview
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.95)
  }

  const startBooth = async () => {
    if (!cameraReady) return
    setIsShooting(true)
    setShotCount(0)
    setStrip(null)
    setMessage(null)
    const captured: string[] = []

    for (let shot = 0; shot < TOTAL_SHOTS; shot++) {
      for (let sec = COUNTDOWN_SECONDS; sec > 0; sec--) {
        setCountdown(sec)
        await sleep(1000)
      }
      setCountdown(null)

      setFlash(true)               // the screen goes white and lights your face
      await sleep(FLASH_LEAD_MS)   // wait while it's bright
      const img = snapFrame()      // the photo is taken DURING the flash
      setFlash(false)              // now fade out

      if (!img) break
      captured.push(img)
      setShotCount(captured.length)
      if (shot < TOTAL_SHOTS - 1) await sleep(PAUSE_MS)
    }

    if (captured.length === TOTAL_SHOTS) {
      setIsBuilding(true)
      try {
        const blob = await buildStrip(captured)
        setStrip({ blob, url: URL.createObjectURL(blob) })
      } catch (err) {
        console.error('Strip failed:', err)
        setMessage("Couldn't build your strip. Tap Retake to try again.")
      } finally {
        setIsBuilding(false)
      }
    } else {
      setMessage("Couldn't take the photo. Try again.")
    }

    setIsShooting(false)
  }

  const retake = () => {
    setShotCount(0)
    setStrip(null)
    setMessage(null)
    setCameraReady(false) // the new <video> must load before we allow another shoot
  }

  // the share call has to happen right inside the tap, with no slow await before it
  const handleShare = async () => {
    if (!strip) return
    try {
      await shareStrip(strip.blob)
    } catch (err) {
      console.error('Share failed:', err)
      setMessage("Sharing didn't work. Try Download instead.")
    }
  }

  const handleDownload = () => {
    if (!strip) return
    downloadStrip(strip.blob)
    setMessage('Download started. Look in your Downloads folder (the Files app on iPhone).')
  }

  return (
    <div className="booth">
      <div className={flash ? 'booth-flash on' : 'booth-flash'} />

      {showCamera && (
        <div className="booth-viewfinder">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setCameraReady(true)}
          />
          <div className="booth-counter" role="status">
            {shotCount} / {TOTAL_SHOTS}
          </div>
          {countdown !== null && <div className="booth-countdown">{countdown}</div>}
        </div>
      )}

      {cameraError && <p role="alert">{cameraError}</p>}

      {showCamera ? (
        <button onClick={startBooth} disabled={isShooting || !cameraReady}>
          {isShooting
            ? `Photo ${shotCount + 1} of ${TOTAL_SHOTS}…`
            : cameraReady
              ? 'Start Photobooth'
              : 'Starting camera…'}
        </button>
      ) : (
        <button onClick={retake} disabled={isBuilding}>
          Retake
        </button>
      )}

      {isBuilding && <p role="status">Developing your strip…</p>}

      {strip && <img className="booth-strip" src={strip.url} alt="Your photo strip" />}

      {strip && (
        <div className="booth-actions">
          {canShare && <button onClick={handleShare}>Save / Share</button>}
          <button className={canShare ? 'secondary' : undefined} onClick={handleDownload}>
            Download
          </button>
        </div>
      )}

      {message && <p role="status">{message}</p>}
    </div>
  )
}
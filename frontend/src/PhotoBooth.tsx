import { useEffect, useRef, useState } from 'react'
import './PhotoBooth.css'
import {buildStrip} from './buildStrip'

const TOTAL_SHOTS = 4
const COUNTDOWN_SECONDS = 3

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms))

export default function PhotoBooth() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [photos, setPhotos] = useState<string[]>([])
  const [countdown, setCountdown] = useState<number | null>(null)
  const [isShooting, setIsShooting] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [flash, setFlash] = useState(false)
  const [strip, setStrip] = useState<{ blob: Blob; url: string } | null>(null)

  //console.log('PhotoBooth running, TOTAL_SHOTS =', TOTAL_npSHOTS)

  const showCamera = photos.length < TOTAL_SHOTS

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
    setPhotos([])
    setStrip(null)
    const captured: string[] = []

    for (let shot = 0; shot < TOTAL_SHOTS; shot++) {
      for (let sec = COUNTDOWN_SECONDS; sec > 0; sec--) {
        setCountdown(sec)
        await sleep(1000)
      }
      setCountdown(null)

      const img = snapFrame()
      setFlash(true)
      setTimeout(() => setFlash(false), 150)
      if (img) {
        captured.push(img)
        setPhotos([...captured])
      }
      await sleep(500)
    }

    if(captured.length == TOTAL_SHOTS) {
      const blob = await buildStrip(captured)
      setStrip({blob, url: URL.createObjectURL(blob)})
    }

    setIsShooting(false)
  }

  const retake = () => {
    setPhotos([])
    setStrip(null)
    setCameraReady(false) // the new <video> must load before we allow another shoot
  }


  return (
    <div className="booth">
      {showCamera && (
        <div className="booth-viewfinder">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setCameraReady(true)}
          />
          {countdown !== null && <div className="booth-countdown">{countdown}</div>}
          {flash && <div className="booth-flash" />}
        </div>
      )}

      {cameraError && <p role="alert">{cameraError}</p>}

      {showCamera ? (
        <button onClick={startBooth} disabled={isShooting || !cameraReady}>
          {isShooting
            ? `Photo ${photos.length + 1} of ${TOTAL_SHOTS}…`
            : cameraReady
              ? 'Start Photobooth'
              : 'Starting camera…'}
        </button>
      ) : (
        <button onClick={retake}>Retake</button>
      )}

      {strip ? (
        <img className="booth-strip" src={strip.url} alt="Your photo strip" />
      ) : (
        photos.length > 0 && (
          <div className="booth-results">
            {photos.map((src, i) => (
              <img key={i} src={src} alt={`Shot ${i + 1}`} />
            ))}
          </div>
        )
      )}
    </div>
  )
}
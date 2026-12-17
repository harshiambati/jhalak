// Strip design, in "logical" pixels. Change these to restyle the strip.
const SLOT_W = 520
const SLOT_H = 390 // 4:3 photos
const PADDING = 44
const GAP = 28
const FOOTER = 150
const SHADOW = 8
const OUTLINE = 6
const SCALE = 2 // draw at 2x so the strip stays sharp on retina screens

const FONT = 'system-ui, sans-serif'
const APP_NAME = 'jhalak'

// Canvas can't read CSS variables, so the palette is repeated here
const COLORS = {
  paper: '#f3ead2',
  ink: '#0b0b1f',
  gold: '#f0a929',
  pink: '#f59aa8',
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load photo'))
    img.src = src
  })
}

// Fill a rectangle with a photo, cropping the extra from the center
function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / img.width, h / img.height)
  const sw = w / scale // how much of the photo fits (in photo pixels)
  const sh = h / scale
  const sx = (img.width - sw) / 2
  const sy = (img.height - sh) / 2
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
}

function sparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI / 4) * i - Math.PI / 2
    const radius = i % 2 === 0 ? r : r * 0.28 // long points, short dips
    const px = cx + Math.cos(angle) * radius
    const py = cy + Math.sin(angle) * radius
    if (i === 0) {
      ctx.moveTo(px, py)
    } else {
      ctx.lineTo(px, py)
    }
  }
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.lineWidth = 3
  ctx.lineJoin = 'round'
  ctx.strokeStyle = COLORS.ink
  ctx.stroke()
}

export async function buildStrip(photos: string[]): Promise<Blob> {
  const images = await Promise.all(photos.map(loadImage))
  const count = images.length

  const width = SLOT_W + PADDING * 2
  const photosBottom = PADDING + count * SLOT_H + (count - 1) * GAP
  const height = photosBottom + FOOTER

  const canvas = document.createElement('canvas')
  canvas.width = width * SCALE
  canvas.height = height * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not supported')

  ctx.scale(SCALE, SCALE) // from here on, we draw in logical pixels
  ctx.imageSmoothingQuality = 'high'

  // paper
  ctx.fillStyle = COLORS.paper
  ctx.fillRect(0, 0, width, height)

  // thin inner frame
  ctx.strokeStyle = COLORS.ink
  ctx.lineWidth = 4
  ctx.strokeRect(14, 14, width - 28, height - 28)

  // photos
  images.forEach((img, i) => {
    const x = PADDING
    const y = PADDING + i * (SLOT_H + GAP)

    ctx.fillStyle = COLORS.ink // hard offset shadow
    ctx.fillRect(x + SHADOW, y + SHADOW, SLOT_W, SLOT_H)

    drawCover(ctx, img, x, y, SLOT_W, SLOT_H)

    ctx.strokeStyle = COLORS.ink // outline
    ctx.lineWidth = OUTLINE
    ctx.strokeRect(x, y, SLOT_W, SLOT_H)
  })

  // footer: name, date, sparkles
  const cx = width / 2
  const nameY = photosBottom + 68
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = COLORS.ink
  ctx.font = `800 52px ${FONT}`
  ctx.fillText(APP_NAME, cx, nameY)

  ctx.font = `600 22px ${FONT}`
  const date = new Date()
    .toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    .toUpperCase()
  ctx.fillText(date, cx, nameY + 46)

  sparkle(ctx, cx - 160, nameY, 22, COLORS.pink)
  sparkle(ctx, cx + 160, nameY, 22, COLORS.gold)
  sparkle(ctx, cx - 200, nameY - 24, 10, COLORS.gold)
  sparkle(ctx, cx + 200, nameY + 22, 10, COLORS.pink)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not create strip'))),
      'image/jpeg',
      0.92,
    )
  })
}
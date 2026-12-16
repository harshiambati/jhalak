import './PopEyes.css'

// A point on a cubic Bézier curve, one axis at a time (t goes from 0 to 1)
const bez = (t: number, a: number, b: number, c: number, d: number) => {
  const u = 1 - t
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const TOP = [0.12, 0.27, 0.42, 0.58, 0.73, 0.88]
const BOTTOM = [0.15, 0.32, 0.5, 0.68, 0.85]

function Eye({ wink = false }: { wink?: boolean }) {
  return (
    <g>
      <g className={wink ? 'wink' : undefined}>
        {/* spiky lower lashes with an olive stripe */}
        {BOTTOM.map((t) => {
          const x = bez(t, -70, -40, 40, 70)
          const y = bez(t, 6, 30, 30, 6)
          const tx = x + (t - 0.5) * 60
          const ty = y + 32
          return (
            <g key={t}>
              <polygon
                className="lash-bottom"
                points={`${x - 4},${y - 2} ${x + 4},${y - 2} ${tx},${ty}`}
              />
              <line
                className="lash-stripe"
                x1={lerp(x, tx, 0.3)} y1={lerp(y, ty, 0.3)}
                x2={lerp(x, tx, 0.6)} y2={lerp(y, ty, 0.6)}
              />
            </g>
          )
        })}

        <path className="eye-shape" d="M-70 6 C-40 -36 40 -36 70 6 C40 30 -40 30 -70 6 Z" />
        <circle className="pupil" cx="0" cy="-1" r="17" />
        <path className="star" d="M0 -10 L3 -4 L10 -1 L3 2 L0 9 L-3 2 L-10 -1 L-3 -4 Z" />
        <ellipse className="glint" cx="9" cy="-9" rx="2.5" ry="5" transform="rotate(30 9 -9)" />

        {/* pink upper lashes */}
        {TOP.map((t) => {
          const x = bez(t, -70, -40, 40, 70)
          const y = bez(t, 6, -36, -36, 6)
          const tx = x + (t - 0.5) * 40
          const ty = y - 20
          return (
            <polygon
              key={t}
              className="lash-top"
              points={`${x - 5},${y + 2} ${x + 5},${y + 2} ${tx},${ty}`}
            />
          )
        })}
      </g>

      {/* the closed eye: a curved line that fades in during the wink */}
      {wink && <path className="eye-closed" d="M-70 6 Q0 34 70 6" />}
    </g>
  )
}

export default function PopEyes() {
  return (
    <svg viewBox="0 0 400 170" className="pop-eyes" role="img" aria-label="Winking eyes">
      <defs>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect width="400" height="170" rx="18" fill="#e8402a" />
      <g transform="translate(110 88)"><Eye /></g>
      <g transform="translate(290 88) scale(-1 1)"><Eye wink /></g>
      <rect width="400" height="170" rx="18" filter="url(#grain)" className="grain" />
    </svg>
  )
}
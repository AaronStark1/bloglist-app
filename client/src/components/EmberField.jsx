import { useRef } from 'react'
import { useCanvasPainter } from '../lib/hooks'
import { readCanvasPalette } from '../lib/palette'

// Generated light: radial ember gradients (16%–28% alpha), each centre drifting
// on its own sines of time. On ink the canvas is screened over the page; on paper
// it is multiplied in at under half the strength (--light-strength), as a wash.
//           cx    cy    ax    ay    ωx    ωy    phase  radius  alpha
const BLOBS = [
  [0.16, 0.26, 0.1, 0.08, 0.23, 0.19, 0.0, 0.46, 0.24],
  [0.7, 0.18, 0.12, 0.09, 0.17, 0.27, 1.7, 0.38, 0.18],
  [0.5, 0.64, 0.16, 0.1, 0.21, 0.15, 3.1, 0.52, 0.28],
  [0.88, 0.74, 0.08, 0.12, 0.29, 0.21, 4.4, 0.34, 0.16],
  [0.28, 0.9, 0.12, 0.07, 0.15, 0.31, 5.6, 0.4, 0.22],
]

export default function EmberField({ className, count = BLOBS.length, intensity = 1 }) {
  const ref = useRef(null)

  useCanvasPainter(
    ref,
    (ctx, width, height, time) => {
      const span = Math.max(width, height)
      const { heat, blend } = readCanvasPalette()
      ctx.globalCompositeOperation = blend
      for (const [cx, cy, ax, ay, wx, wy, phase, radius, alpha] of BLOBS.slice(0, count)) {
        const x = (cx + ax * Math.sin(time * wx + phase)) * width
        const y = (cy + ay * Math.sin(time * wy + phase * 1.3)) * height
        const r = radius * span
        const light = ctx.createRadialGradient(x, y, 0, x, y, r)
        light.addColorStop(0, `rgba(${heat}, ${alpha * intensity})`)
        light.addColorStop(1, `rgba(${heat}, 0)`)
        ctx.fillStyle = light
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
    },
    { maxDpr: 1, resolution: 0.5 }
  )

  return <canvas ref={ref} className={className} aria-hidden="true" />
}

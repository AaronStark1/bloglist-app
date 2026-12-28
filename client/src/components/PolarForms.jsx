import { useRef } from 'react'
import { stageProgress } from '../lib/frame'
import { useCanvasPainter } from '../lib/hooks'
import { readCanvasPalette } from '../lib/palette'

const FORMS = 3
const STEPS = 240
const TAU = Math.PI * 2

// Three nested closed forms. Each walks a polar loop (0..2π) whose radius is
// modulated by two summed sines of angle and time, filled with a radial ember
// gradient (16% → 0%) and stroked at 34%. On paper the layer as a whole is thinned
// by --light-strength, so the stroke is drawn that much stronger to keep its weight.
// The figure scales 0.72 → 1.22 with the stage's progress (the --p the engine writes).
export default function PolarForms({ stageRef, className }) {
  const ref = useRef(null)

  useCanvasPainter(
    ref,
    (ctx, width, height, time) => {
      const p = stageProgress(stageRef.current)
      const scale = 0.72 + p * 0.5
      const narrow = width < 700
      const cx = width * (narrow ? 0.5 : 0.64)
      const cy = height * (narrow ? 0.34 : 0.44)
      const base = Math.min(width, height) * (narrow ? 0.42 : 0.38)

      const { ember, heat, blend, strength } = readCanvasPalette()
      ctx.globalCompositeOperation = blend
      for (let k = 0; k < FORMS; k += 1) {
        const radius = base * (1 - k * 0.26) * scale
        ctx.beginPath()
        for (let i = 0; i <= STEPS; i += 1) {
          const angle = (i / STEPS) * TAU
          const r =
            radius *
            (1 +
              0.085 * Math.sin(3 * angle + time * (0.55 + k * 0.18) + k * 1.9) +
              0.045 * Math.sin(7 * angle - time * (0.8 - k * 0.12) + k * 0.7))
          const x = cx + Math.cos(angle) * r
          const y = cy + Math.sin(angle) * r
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.closePath()
        const fill = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.14)
        fill.addColorStop(0, `rgba(${heat}, .16)`)
        fill.addColorStop(1, `rgba(${heat}, 0)`)
        ctx.fillStyle = fill
        ctx.fill()
        ctx.lineWidth = 1.2
        ctx.strokeStyle = `rgba(${ember}, ${0.34 / strength})`
        ctx.stroke()
      }
      ref.current.dataset.scale = scale.toFixed(4)
    },
    { maxDpr: 1.5 }
  )

  return <canvas ref={ref} className={className} aria-hidden="true" />
}

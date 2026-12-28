import { useLayoutEffect, useRef } from 'react'
import { stageProgress } from '../lib/frame'
import { useCanvasPainter } from '../lib/hooks'
import { ROMAN } from '../lib/format'
import { readCanvasPalette } from '../lib/palette'
import { VOLUMES, valueAt } from '../lib/series'

/** Plot area inside the canvas, in CSS pixels. Leaves the top-left corner to the readout. */
export function plotBox(width, height) {
  const left = 18
  const right = 18
  const bottom = 40
  const top = Math.max(28, Math.round(height * 0.16))
  return { left, top, width: Math.max(1, width - left - right), height: Math.max(1, height - top - bottom) }
}

export default function TracePlot({ points, stageRef, label }) {
  const ref = useRef(null)
  const dataRef = useRef(null)
  // Layout effects run before the painter's first frame, so the draw always has data.
  useLayoutEffect(() => {
    dataRef.current = { points, max: points[points.length - 1][1] }
  })

  useCanvasPainter(ref, (ctx, width, height, time) => {
    const canvas = ref.current
    const { points: series, max } = dataRef.current
    const p = stageProgress(stageRef.current)
    const { ember, bone, mist, glow } = readCanvasPalette()
    const box = plotBox(width, height)
    const X = (x) => box.left + x * box.width
    const Y = (y) => box.top + box.height * (1 - (max > 0 ? y / max : 0))

    // Hairline grid: one column per volume, quarter rules across.
    ctx.lineWidth = 1
    ctx.strokeStyle = `rgba(${bone}, .08)`
    ctx.beginPath()
    for (let k = 0; k <= VOLUMES; k += 1) {
      const x = Math.round(X(k / VOLUMES)) + 0.5
      ctx.moveTo(x, box.top)
      ctx.lineTo(x, box.top + box.height)
    }
    for (let r = 0; r <= 4; r += 1) {
      const y = Math.round(box.top + (box.height * r) / 4) + 0.5
      ctx.moveTo(box.left, y)
      ctx.lineTo(box.left + box.width, y)
    }
    ctx.stroke()

    ctx.fillStyle = `rgba(${mist}, .85)`
    ctx.font = '500 10px Manrope, system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ROMAN.forEach((numeral, k) => ctx.fillText(numeral, X((k + 0.5) / VOLUMES), box.top + box.height + 14))

    // The whole series, once, in 22% bone.
    ctx.lineJoin = 'miter'
    ctx.strokeStyle = `rgba(${bone}, .22)`
    ctx.lineWidth = 1.25
    ctx.beginPath()
    series.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(X(x), Y(y)) : ctx.lineTo(X(x), Y(y))))
    ctx.stroke()

    // Again in ember, strictly from 0 to p.
    const headX = X(p)
    const headY = Y(valueAt(series, p))
    ctx.strokeStyle = `rgb(${ember})`
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.moveTo(X(series[0][0]), Y(series[0][1]))
    for (let i = 1; i < series.length && series[i][0] < p; i += 1) ctx.lineTo(X(series[i][0]), Y(series[i][1]))
    ctx.lineTo(headX, headY)
    ctx.stroke()

    // Soft halo and pulsing dot at the trace head.
    const pulse = (Math.sin(time * 3.2) + 1) / 2
    const haloRadius = 16 + pulse * 10
    const halo = ctx.createRadialGradient(headX, headY, 0, headX, headY, haloRadius)
    halo.addColorStop(0, `rgba(${ember}, ${0.3 + pulse * 0.14})`)
    halo.addColorStop(1, `rgba(${ember}, 0)`)
    ctx.globalCompositeOperation = glow
    ctx.fillStyle = halo
    ctx.fillRect(headX - haloRadius, headY - haloRadius, haloRadius * 2, haloRadius * 2)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = `rgb(${ember})`
    ctx.beginPath()
    ctx.arc(headX, headY, 3.4 + pulse * 1.3, 0, Math.PI * 2)
    ctx.fill()

    // Published for inspection: the exact head and geometry this frame drew.
    canvas.dataset.p = String(p)
    canvas.dataset.headX = headX.toFixed(3)
    canvas.dataset.headY = headY.toFixed(3)
    canvas.dataset.box = `${box.left},${box.top},${box.width},${box.height},${max}`
  })

  return <canvas ref={ref} role="img" aria-label={label} />
}

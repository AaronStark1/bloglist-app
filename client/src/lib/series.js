// Stage 3's data: cumulative endorsements across the archive in logging order.
//
// The archive is cut into five volumes that each span exactly a fifth of the
// x axis, so volume k ends at x = (k + 1) / 5 and the curve passes through that
// volume's running total there. Entries inside a volume are spaced evenly. The
// readout, the trace head and the lit row all come from valueAt(points, p) and
// Math.floor(p * 5): one number rendered three ways.

export const VOLUMES = 5

export function buildArchive(entries) {
  const n = entries.length
  const points = [[0, 0]]
  let total = 0
  let first = 0

  const rows = Array.from({ length: VOLUMES }, (_, k) => {
    const items = entries.slice(Math.round((k * n) / VOLUMES), Math.round(((k + 1) * n) / VOLUMES))
    items.forEach((entry, j) => {
      total += entry.likes ?? 0
      points.push([(k + (j + 1) / items.length) / VOLUMES, total])
    })
    if (items.length === 0) points.push([(k + 1) / VOLUMES, total])
    const lead = items.reduce((best, entry) => (!best || (entry.likes ?? 0) > (best.likes ?? 0) ? entry : best), null)
    const row = { index: k, from: first + 1, to: first + items.length, total, lead }
    first += items.length
    return row
  })

  return { points, rows, total, count: n }
}

/** Piecewise-linear value of the series at p ∈ [0, 1]. */
export function valueAt(points, p) {
  if (p <= points[0][0]) return points[0][1]
  for (let i = 1; i < points.length; i += 1) {
    const [x1, y1] = points[i]
    if (p <= x1) {
      const [x0, y0] = points[i - 1]
      return x1 === x0 ? y1 : y0 + (y1 - y0) * ((p - x0) / (x1 - x0))
    }
  }
  return points[points.length - 1][1]
}

/** The volume being traced at p: Math.floor(p * 5), held at the last one when p = 1. */
export const volumeAt = (p) => Math.min(VOLUMES - 1, Math.floor(p * VOLUMES))

/** 1-based number of the entry whose segment contains p. */
export function entryAt(points, count, p) {
  let passed = 0
  for (let i = 1; i < points.length; i += 1) if (points[i][0] < p) passed += 1
  return Math.max(1, Math.min(count, passed + 1))
}

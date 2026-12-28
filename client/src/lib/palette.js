// Theme colours for the 2D canvases, read from tokens.css once per theme.
//
// Painters run every frame, and getComputedStyle there would force a style
// flush each time. They read this cached object instead; lib/theme.jsx drops the
// cache whenever it commits a theme.

const cache = new Map()

export function readCanvasPalette() {
  const root = document.documentElement
  const theme = root.dataset.theme
  const cached = cache.get(theme)
  if (cached) return cached

  const style = getComputedStyle(root)
  const token = (name) => style.getPropertyValue(name).trim()
  const blend = token('--light-blend')
  const palette = {
    ember: token('--ember-rgb'), // marks: lines, dots
    heat: token('--heat-rgb'), // light: fills and washes
    bone: token('--bone-rgb'),
    mist: token('--mist-rgb'),
    blend, // 'screen' on ink, 'multiply' on paper
    glow: blend === 'screen' ? 'screen' : 'source-over', // for light drawn over other marks
    strength: Number(token('--light-strength')) || 1, // how far CSS thins the light layers
  }
  cache.set(theme, palette)
  return palette
}

export const invalidateCanvasPalette = () => cache.clear()

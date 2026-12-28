// The single scroll engine.
//
// One passive scroll listener schedules at most one requestAnimationFrame. That
// frame measures every registered pinned stage, writes its progress as --p (and
// any derived custom properties such as --wipe) on the stage element, runs the
// stage's DOM callback, and only then repaints the painters that are on screen
// (the canvases and the orbit hero's spring simulation). CSS, DOM text and
// canvas therefore always draw from the same progress value in the same frame.
// Painters keep the loop alive while visible (for their time-based motion);
// with reduced motion they repaint only when progress changes or they ask to.

const stages = new Map()
const painters = new Set()
const motionQuery =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false }

let raf = 0
let scrollDirty = true
let progressChanged = true
let listening = false

const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value)
export const round4 = (value) => Math.round(value * 1e4) / 1e4

function measureStages() {
  const viewport = window.innerHeight
  const reads = []
  for (const stage of stages.values()) {
    const rect = stage.el.getBoundingClientRect()
    reads.push([stage, rect, rect.height - stage.pin.offsetHeight])
  }
  for (const [stage, rect, pinned] of reads) {
    const active = rect.bottom > 0 && rect.top < viewport
    if (active !== stage.active) {
      stage.active = active
      stage.el.toggleAttribute('data-active', active)
    }
    const p = pinned > 0 ? round4(clamp01(-rect.top / pinned)) : 0
    if (p === stage.p) continue
    stage.p = p
    stage.el.style.setProperty('--p', String(p))
    if (stage.derive) {
      for (const [name, value] of Object.entries(stage.derive(p))) {
        stage.el.style.setProperty(name, String(value))
      }
    }
    stage.onProgress?.(p)
    progressChanged = true
  }
}

// Measure if needed, then repaint the painters that are on screen and due.
// Returns true while any of them needs another frame.
function paintVisible(now) {
  if (scrollDirty) {
    scrollDirty = false
    measureStages()
  }
  const animate = !motionQuery.matches
  const viewport = window.innerHeight
  let keepRunning = false
  for (const painter of painters) {
    const rect = painter.el.getBoundingClientRect()
    if (rect.width === 0 || rect.bottom <= 0 || rect.top >= viewport) continue
    if (animate || progressChanged || painter.dirty) {
      painter.dirty = false
      // A painter may ask for another frame (e.g. springs still settling
      // under reduced motion, when the loop would otherwise go idle).
      if (painter.paint(animate ? now / 1000 : 0) === true) {
        painter.dirty = true
        keepRunning = true
      }
    }
    if (animate) keepRunning = true
  }
  progressChanged = false
  return keepRunning
}

function frame(now) {
  raf = 0
  if (paintVisible(now)) wake()
}

export function wake() {
  if (!raf) raf = requestAnimationFrame(frame)
}

function onScroll() {
  scrollDirty = true
  wake()
}

function onResize() {
  scrollDirty = true
  progressChanged = true
  wake()
}

function listen() {
  if (listening) return
  listening = true
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
  motionQuery.addEventListener?.('change', onResize)
}

function releaseIfIdle() {
  if (!listening || stages.size > 0 || painters.size > 0) return
  listening = false
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  motionQuery.removeEventListener?.('change', onResize)
}

/**
 * Pin a stage. `pin` is its sticky child; progress runs 0 → 1 across the
 * distance the pin stays stuck (stage height minus pin height).
 */
export function registerStage(el, pin, { onProgress, derive } = {}) {
  const stage = { el, pin, p: -1, active: false, onProgress, derive }
  stages.set(el, stage)
  listen()
  scrollDirty = true
  wake()
  return () => {
    stages.delete(el)
    releaseIfIdle()
  }
}

/** The progress last written to a stage (0 before its first frame). */
export function stageProgress(el) {
  const stage = el ? stages.get(el) : undefined
  return stage && stage.p >= 0 ? stage.p : 0
}

/** Re-run a stage's DOM callback, e.g. after the data behind it changed. */
export function refreshStage(el) {
  const stage = el ? stages.get(el) : undefined
  if (!stage || stage.p < 0) return
  stage.onProgress?.(stage.p)
  progressChanged = true
  wake()
}

export function registerPainter(el, paint) {
  const painter = { el, paint, dirty: true }
  painters.add(painter)
  listen()
  wake()
  return {
    invalidate() {
      painter.dirty = true
      wake()
    },
    dispose() {
      painters.delete(painter)
      releaseIfIdle()
    },
  }
}

/**
 * Repaint now, in the current task, instead of on the next frame. A theme commit
 * needs this: a View Transition snapshots the page right after it, and a canvas
 * still holding the old theme's pixels would be captured with them. Painters off
 * screen stay marked and repaint when they scroll into view.
 */
export function repaintPainters() {
  for (const painter of painters) painter.dirty = true
  if (paintVisible(performance.now())) wake()
}

export const prefersReducedMotion = () => motionQuery.matches

// "Ember Ink Aperture": how one theme opens into the other.
//
// A press on a theme toggle runs a native View Transition. The browser snapshots
// the page (live canvases and preserve-3d folios included), the new theme is
// committed, and its snapshot opens through a circle that grows from the centre
// of the toggle. One canvas draws the frontier on that circle's edge: a pigment
// bloom, the rim, two registration rings and a stipple of ink running ahead. It
// reads the clip animation's own clock every frame, so it cannot leave the edge.
//
// Every other change (another tab, a plain setTheme, a browser without View
// Transitions) takes a CSS cross-fade, and reduced motion flips with neither.
// The matching CSS is in styles/theme-transition.css.

import { prefersReducedMotion } from './frame'

// Fallbacks for --ts-dur and --ts-ease, plus how far the index ring turns (deg).
const RUNS = {
  dark: { duration: 1250, easing: 'cubic-bezier(.35, .15, .55, .92)', turn: 24 }, // inking: clockwise
  light: { duration: 1150, easing: 'cubic-bezier(.32, .14, .5, .92)', turn: -24 }, // opening: counter-clockwise
}
const COLOURS = {
  rim: '--ts-rim',
  accent: '--ts-rim-accent',
  tick: '--ts-tick',
  major: '--ts-tick-major',
  glow: '--ts-glow',
}

// Open past the farthest corner, so the edge is still moving when it leaves the
// screen and the old theme never lingers there while the easing settles.
const OVERSHOOT = 1.15
const CROSS_FADE_MS = 420
const CUT_SHORT_MS = 120
const HURRY = 3.5
const MAX_DPR = 2

const TAU = Math.PI * 2
const TOP = -TAU / 4
const DEG = Math.PI / 180
const SPECKS = 36
const BLOOM = 17 // px of soft pigment either side of the rim
// Falloff of the bloom: [distance from the rim, strength], both 0 to 1.
const SOFT = [[0, 1], [0.18, 0.82], [0.38, 0.46], [0.6, 0.17], [0.8, 0.04], [1, 0]]

let seam = null // overlay nodes, built on first use
let activeRun = null // the run in flight, if any
let heldToggle = null // toggle whose hover look is pinned
let crossFadeTimer = 0

const root = document.documentElement
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeInOut = (x) => x * x * (3 - 2 * x)
const easeOut = (x) => 1 - (1 - x) * (1 - x)
const backOut = (x) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2 // runs past, then settles
const fract = (x) => x - Math.floor(x)

function toMs(value, fallback) {
  const n = parseFloat(value)
  if (!Number.isFinite(n)) return fallback
  return /ms\s*$/.test(value) ? n : n * 1000
}

const isInside = (el, { clientX, clientY }) => {
  const box = el.getBoundingClientRect()
  return clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom
}

/** The theme a run in flight is heading for; its commit may not have happened yet. */
export const targetTheme = () => activeRun?.theme ?? null

// ---- commit --------------------------------------------------------------------

// Commit with every CSS transition frozen, and flush style before the freeze
// lifts: the snapshot taken next holds the settled theme, never a mid-fade frame.
function commitFrozen(commit) {
  root.classList.add('vt-capturing')
  try {
    commit()
    void root.offsetWidth
  } finally {
    root.classList.remove('vt-capturing')
  }
}

// Tactile detent: the glyph clicks round one notch. The toggle clears the class.
function detent(toggle) {
  if (!toggle) return
  toggle.classList.remove('is-detent')
  void toggle.offsetWidth // restart the keyframes on a rapid second press
  toggle.classList.add('is-detent')
}

function endCrossFade() {
  clearTimeout(crossFadeTimer)
  root.classList.remove('theme-switching')
}

function crossFade(commit) {
  endCrossFade()
  root.classList.add('theme-switching')
  commit()
  crossFadeTimer = setTimeout(endCrossFade, CROSS_FADE_MS)
}

// The page under a View Transition cannot be hovered, so a toggle under the
// pointer would drop its hover look for the run and take it back afterwards.
// Pin the look until the pointer next moves or presses.
function holdHover(toggle) {
  if (!toggle?.matches(':hover')) return
  releaseHover()
  heldToggle = toggle
  toggle.classList.add('is-held')
  document.addEventListener('pointermove', onPointerAfterRun, { passive: true })
  document.addEventListener('pointerdown', onPointerAfterRun, { passive: true })
}

function onPointerAfterRun() {
  if (!activeRun) releaseHover()
}

function releaseHover() {
  heldToggle?.classList.remove('is-held')
  heldToggle = null
  document.removeEventListener('pointermove', onPointerAfterRun)
  document.removeEventListener('pointerdown', onPointerAfterRun)
}

// ---- the frontier ----------------------------------------------------------------

function ensureSeam() {
  if (seam) return seam
  const host = document.createElement('div')
  host.className = 'theme-seam-overlay'
  host.setAttribute('aria-hidden', 'true')
  const canvas = document.createElement('canvas')
  canvas.className = 'theme-seam-canvas'
  host.append(canvas)
  document.body.append(host)
  seam = { host, canvas, ctx: canvas.getContext('2d') }
  return seam
}

// The --ts-* tokens of the theme now showing, resolved to colours a canvas takes.
function seamColours() {
  const { host } = seam
  const out = {}
  for (const [key, token] of Object.entries(COLOURS)) {
    host.style.color = `var(${token})`
    out[key] = getComputedStyle(host).color
  }
  host.style.color = ''
  // The bloom fades to nothing, which needs the glow's channels apart from its alpha.
  const [r, g, b, a = 1] = out.glow.match(/[\d.]+/g).map(Number)
  out.glow = `${r}, ${g}, ${b}`
  out.glowAlpha = a
  return out
}

// Ink droplets, seeded so every run is the same print. They gather round `heading`,
// the direction of the farthest corner: the edge is on screen longest there.
function scatterSpecks(heading) {
  return Array.from({ length: SPECKS }, (_, i) => {
    const side = 2 * fract((i + 1) * 0.618034) - 1 // golden ratio: evenly spread, never regular
    const seed = fract(Math.sin((i + 1) * 127.1) * 43758.5453)
    return {
      angle: heading + Math.sign(side) * Math.abs(side) ** 1.8 * 75 * DEG,
      lead: 4 + seed * 18,
      size: seed > 0.4 ? 2 : 1,
      phase: seed * TAU,
      rate: 9 + seed * 8,
    }
  })
}

// One frame of the frontier. `t` is how far through the run we are and `p` how far
// open the aperture is (t through the aperture's easing), both 0 to 1.
function drawFrontier(run, t, p) {
  const { ctx, canvas } = seam
  const { dpr, r0, r1, turn, colours, specks, toward } = run.geometry
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  // In over the first 6%, held, then dissolved to nothing by the end.
  const envelope = clamp01(t / 0.06) * (t > 0.82 ? 1 - easeOut(clamp01((t - 0.82) / 0.18)) : 1)
  const rad = r0 + (r1 - r0) * p
  if (envelope <= 0 || rad < 0.5) return

  ctx.setTransform(dpr, 0, 0, dpr, run.x * dpr, run.y * dpr)
  ctx.lineCap = 'butt'
  const pen = (width, colour, alpha) => {
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    ctx.globalAlpha = alpha
  }
  const ring = (r) => {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, TAU)
    ctx.stroke()
  }
  const spokes = (count, from, to, pick) => {
    ctx.beginPath()
    for (let i = 0; i < count; i += 1) {
      if (!pick(i)) continue
      const angle = (i * TAU) / count + TOP
      ctx.moveTo(Math.cos(angle) * from, Math.sin(angle) * from)
      ctx.lineTo(Math.cos(angle) * to, Math.sin(angle) * to)
    }
    ctx.stroke()
  }

  // Pigment bloom: soaks out either side of the edge and is gone within 17px.
  const inner = Math.max(0, rad - BLOOM)
  const outer = rad + BLOOM
  const mid = (rad - inner) / (outer - inner)
  const bloom = ctx.createRadialGradient(0, 0, inner, 0, 0, outer)
  for (const [distance, strength] of SOFT) {
    const stop = `rgba(${colours.glow}, ${colours.glowAlpha * strength})`
    bloom.addColorStop(mid + distance * (1 - mid), stop)
    if (distance > 0) bloom.addColorStop(mid - distance * mid, stop)
  }
  pen(outer - inner, bloom, envelope)
  ring((inner + outer) / 2)

  // The rim sits exactly on the clip: ember where it leads, bone or ink on the
  // flanks. A finer bezel follows just inside.
  const sheen = ctx.createLinearGradient(toward.y * rad, -toward.x * rad, -toward.y * rad, toward.x * rad)
  sheen.addColorStop(0, colours.accent)
  sheen.addColorStop(0.5, colours.rim)
  sheen.addColorStop(1, colours.accent)
  pen(1.5, sheen, envelope)
  ring(rad)
  pen(0.75, colours.rim, envelope * 0.55)
  ring(rad * 0.972)

  // Registration: the rings sweep most of the way, then the last few degrees seat
  // with a sprung click.
  const turned = t < 0.46 ? 0.86 * easeInOut(t / 0.46) : t < 0.6 ? 0.86 + 0.14 * backOut((t - 0.46) / 0.14) : 1
  const settle = clamp01((t - 0.03) / 0.09)

  // Outer index ring: 60 ticks (a major every 30deg) under four quadrant arcs.
  const index = rad * 0.89
  ctx.save()
  ctx.rotate(turn * turned * DEG)
  pen(1, colours.tick, envelope * settle)
  spokes(60, index, index - rad * 0.016, (i) => i % 5 !== 0)
  pen(1.5, colours.major, envelope * settle)
  spokes(60, index, index - rad * 0.034, (i) => i % 5 === 0)
  pen(1, colours.accent, envelope * settle * 0.7)
  ctx.beginPath()
  for (let q = 0; q < 4; q += 1) {
    const from = q * (TAU / 4) + 7 * DEG
    const to = (q + 1) * (TAU / 4) - 7 * DEG
    const r = index + rad * 0.014
    ctx.moveTo(Math.cos(from) * r, Math.sin(from) * r)
    ctx.arc(0, 0, r, from, to)
  }
  ctx.stroke()
  ctx.restore()

  // Inner drafting reticle: crosshair hairlines on the axes and twelve minor ticks
  // between them, geared the other way. Lets go as the screen clears. The arms
  // reach well in, so one is still in view when the ring itself has left the screen.
  const reticle = envelope * settle * (1 - easeInOut(clamp01((t - 0.68) / 0.18)))
  if (reticle > 0.004) {
    ctx.save()
    ctx.rotate(turn * turned * -0.6 * DEG)
    pen(1, colours.tick, reticle)
    spokes(16, rad * 0.708, rad * 0.732, (i) => i % 4 !== 0)
    pen(1.25, colours.major, reticle)
    spokes(16, rad * 0.5, rad * 0.79, (i) => i % 4 === 0)
    ctx.restore()
  }

  // Ink stipple: square specks fluttering just ahead of the edge, on whole device
  // pixels so they stay crisp. Gone by 82%, before the frontier itself dissolves.
  const wet = envelope * clamp01((t - 0.04) / 0.1) * (1 - clamp01((t - 0.66) / 0.16))
  if (wet > 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = colours.rim
    for (const { angle, lead, size, phase, rate } of specks) {
      const flutter = Math.sin(t * rate + phase)
      const r = rad + lead + flutter * 3
      const drift = angle + (flutter * 2.5) / rad
      ctx.globalAlpha = wet * (0.62 + 0.38 * flutter)
      ctx.fillRect(
        Math.round((run.x + Math.cos(drift) * r) * dpr),
        Math.round((run.y + Math.sin(drift) * r) * dpr),
        Math.round(size * dpr),
        Math.round(size * dpr)
      )
    }
  }
  ctx.globalAlpha = 1
}

// ---- a run ------------------------------------------------------------------------

// Leave no trace: commit if the update callback never got to, stop everything.
function clearRun(run) {
  if (run.done) return
  run.done = true
  run.unwatch()
  clearTimeout(run.fadeTimer)
  cancelAnimationFrame(run.raf)
  if (!run.committed) {
    run.committed = true
    commitFrozen(run.commit)
  }
  run.clip?.cancel()
  seam.host.getAnimations().forEach((animation) => animation.cancel())
  seam.host.classList.remove('is-active')
  seam.canvas.width = seam.canvas.height = 0 // wipes the last frame and frees its memory
  run.toggle?.classList.remove('is-origin')
  if (activeRun === run) {
    activeRun = null
    root.classList.remove('vt-active', 'vt-capturing')
  }
}

// Cut short (a resize, a press elsewhere, the browser skipping it): end the View
// Transition and fade the held last frame as an ordinary fixed layer, so the
// frontier neither pops nor drifts away from an edge that no longer exists.
function fadeRun(run) {
  if (run.done || run.fading) return
  run.fading = true
  run.unwatch()
  cancelAnimationFrame(run.raf)
  run.transition.skipTransition()
  run.clip?.cancel()
  const fade = seam.host.animate({ opacity: [1, 0] }, { duration: CUT_SHORT_MS, easing: 'ease-out', fill: 'forwards' })
  fade.finished.then(() => clearRun(run), () => {})
  run.fadeTimer = setTimeout(() => clearRun(run), CUT_SHORT_MS * 2)
}

// A newer change supersedes the run in flight: finish it now, without a fade.
function endRun() {
  if (!activeRun) return
  const run = activeRun
  run.transition?.skipTransition()
  clearRun(run)
}

// The clip lives in the transition root's space. On phones that is taller than the
// layout viewport and starts above it (it runs under the URL bar), so ask the
// seam's own group where the layout viewport, and with it our canvas, sits inside.
function measureSpace({ width, height }) {
  const space = { dx: 0, dy: 0, width, height }
  try {
    const at = new DOMMatrixReadOnly(getComputedStyle(root, '::view-transition-group(theme-seam)').transform)
    if (Math.abs(at.e) <= width / 2 && Math.abs(at.f) <= height / 2) {
      space.dx = at.e
      space.dy = at.f
    }
    const page = getComputedStyle(root, '::view-transition-group(root)')
    const pageWidth = parseFloat(page.width)
    const pageHeight = parseFloat(page.height)
    space.width = pageWidth >= width && pageWidth <= width * 1.5 ? pageWidth : width + space.dx
    space.height = pageHeight >= height && pageHeight <= height * 1.5 ? pageHeight : height + space.dy
  } catch {
    // no pseudo-element styles: the layout viewport is the best estimate
  }
  return space
}

// Runs once both snapshots exist: open the aperture and drive the frontier with it.
function openAperture(run) {
  if (run.done || run.fading || activeRun !== run) return
  const { host, canvas } = seam
  const spec = RUNS[run.theme]
  const tokens = getComputedStyle(root)
  const duration = toMs(tokens.getPropertyValue('--ts-dur'), spec.duration)
  const easing = tokens.getPropertyValue('--ts-ease').trim() || spec.easing

  const view = { width: host.clientWidth, height: host.clientHeight }
  const space = measureSpace(view)
  const cx = run.x + space.dx
  const cy = run.y + space.dy
  const far = { x: cx > space.width / 2 ? -cx : space.width - cx, y: cy > space.height / 2 ? -cy : space.height - cy }
  const reach = Math.hypot(far.x, far.y)
  // From the toggle's own edge, so a press answers on the first frame.
  const r0 = Math.min(run.r, reach)
  const r1 = Math.ceil(reach * OVERSHOOT)

  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
  canvas.width = Math.round(view.width * dpr)
  canvas.height = Math.round(view.height * dpr)
  run.geometry = {
    dpr,
    r0,
    r1,
    turn: spec.turn,
    colours: seamColours(),
    specks: scatterSpecks(Math.atan2(far.y, far.x)),
    toward: { x: far.x / reach, y: far.y / reach },
  }
  run.clip = root.animate(
    { clipPath: [`circle(${r0}px at ${cx}px ${cy}px)`, `circle(${r1}px at ${cx}px ${cy}px)`] },
    { duration, easing, fill: 'forwards', pseudoElement: '::view-transition-new(root)' }
  )

  const frame = () => {
    if (run.done || run.fading) return
    run.t = clamp01((run.clip.currentTime ?? 0) / duration)
    drawFrontier(run, run.t, run.clip.effect.getComputedTiming().progress ?? run.t)
    run.raf = requestAnimationFrame(frame)
  }
  frame()

  // A scroll leaves the geometry intact, so the run just hurries to its end. A
  // resize does not.
  const hurry = () => {
    if (run.clip.playbackRate === 1) run.clip.updatePlaybackRate(HURRY)
  }
  const disturb = () => fadeRun(run)
  window.addEventListener('scroll', hurry, { passive: true })
  window.addEventListener('resize', disturb, { passive: true })
  run.watching.push(
    () => window.removeEventListener('scroll', hurry),
    () => window.removeEventListener('resize', disturb)
  )
}

// While a View Transition runs, the page lies under its layer and the browser
// sends every click to <html>. A press on a toggle is handed back to it, so it can
// turn the run around. Any other press ends the show at once and goes to whatever
// it was aimed at. Keyboard presses reach the focused element directly.
function passClickThrough(run) {
  const onClick = (event) => {
    if (event.target !== root) return
    const toggle = [...document.querySelectorAll('[data-theme-toggle]')].find((el) => isInside(el, event))
    if (toggle) {
      toggle.click()
      return
    }
    fadeRun(run)
    const { clientX, clientY, ctrlKey, metaKey, shiftKey, altKey } = event
    const aimed = document.elementFromPoint(clientX, clientY)
    if (!aimed || aimed === root || aimed === document.body) return
    aimed.closest('a[href], button, input, summary, [tabindex]')?.focus({ preventScroll: true })
    aimed.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window, clientX, clientY, ctrlKey, metaKey, shiftKey, altKey })
    )
  }
  document.addEventListener('click', onClick)
  run.watching.push(() => document.removeEventListener('click', onClick))
}

function startRun(theme, toggle, commit) {
  const { host } = ensureSeam() // in the DOM, hidden, before the old snapshot is taken
  const box = toggle.getBoundingClientRect()
  const run = {
    theme,
    toggle,
    commit,
    x: box.left + box.width / 2,
    y: box.top + box.height / 2,
    r: box.width / 2,
    t: 0,
    raf: 0,
    fadeTimer: 0,
    committed: false,
    fading: false,
    done: false,
    transition: null,
    clip: null,
    geometry: null,
    watching: [],
    unwatch() {
      this.watching.splice(0).forEach((stop) => stop())
    },
  }
  activeRun = run
  holdHover(toggle)
  toggle.classList.add('is-origin')
  root.classList.add('vt-active')
  passClickThrough(run)

  try {
    run.transition = document.startViewTransition(() => {
      if (run.committed) return // superseded: clearRun has committed this theme already
      run.committed = true
      commitFrozen(commit)
      host.classList.add('is-active')
      detent(toggle)
    })
  } catch {
    clearRun(run)
    return
  }
  run.transition.updateCallbackDone.catch(() => {})
  // Skipped before it could animate, or unable to: end it, and `finished` clears up.
  run.transition.ready.then(() => openAperture(run)).catch(() => run.transition.skipTransition())
  run.transition.finished
    .catch(() => {})
    .then(() => {
      if (run.done || run.fading) return
      // Ended early by the browser with the frontier still sweeping: fade, don't pop.
      if (run.geometry && run.t < 0.97) fadeRun(run)
      else clearRun(run)
    })
}

/**
 * Change to `theme`. `commit` makes the whole change synchronously (attribute,
 * storage, React state, canvases). `toggle` is the pressed theme toggle; without
 * one, or without View Transitions, the page cross-fades instead.
 */
export function transitionTheme({ theme, commit, toggle = null }) {
  endRun()
  if (prefersReducedMotion()) {
    endCrossFade()
    commitFrozen(commit)
    return
  }
  if (toggle && typeof document.startViewTransition === 'function') {
    endCrossFade() // a cross-fade must never be caught in a snapshot
    startRun(theme, toggle, commit)
    return
  }
  crossFade(commit)
  detent(toggle)
}

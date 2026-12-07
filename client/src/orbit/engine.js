// Spring physics for the blog-orbit hero.
//
// React renders the folios once; this engine owns their motion. Every frame
// (one painter on the shared requestAnimationFrame loop in lib/frame.js) it
// computes a target pose per folio for the current layout (intro, orbit, grid,
// focus, filtered out, grabbed), integrates nine damped springs per folio in 4
// substeps with dt capped at 0.033s, and writes transforms straight to the DOM.

import { registerPainter } from '../lib/frame'

const SPRINGS = {
  x: [120, 17],
  y: [120, 17],
  z: [140, 20],
  rx: [160, 18],
  ry: [160, 18],
  rz: [120, 15],
  s: [170, 21],
  o: [90, 19],
  open: [110, 20],
  dim: [90, 19],
}
const KEYS = Object.keys(SPRINGS)
const SUBSTEPS = 4
const DT_MAX = 0.033
const TAU = Math.PI * 2
const DRIFT = 0.035 // rad/s
const SAMPLES = 720
const NARROW = 760
const CLICK_SLOP = 6

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value)
const smoothstep = (t) => t * t * (3 - 2 * t)
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const pose = () => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, o: 1, open: 0, dim: 0 })
const still = () => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 0, o: 0, open: 0, dim: 0 })

export class OrbitEngine {
  constructor({ stage, lockupEl, folioEls, shadowEls, tooltipEl, flyerEl, mini, covers, tilts, seeds, callbacks }) {
    this.stage = stage
    this.lockupEl = lockupEl
    this.zones = []
    this.folioEls = folioEls
    this.shadowEls = shadowEls
    this.tooltipEl = tooltipEl
    this.flyerEl = flyerEl
    this.mini = mini ? { ...mini, cycle: -1 } : null
    this.covers = covers
    this.tilts = [...tilts]
    this.callbacks = callbacks
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const n = folioEls.length
    this.items = Array.from({ length: n }, (_, i) => ({
      p: pose(),
      v: still(),
      target: pose(),
      depth: 0.6 + seeds[i] * 0.8,
      release: 0.25 + i * 0.07,
      flyAngle: 0,
      rank: -1,
      shown: false, // matches the CSS start state (visibility: hidden)
    }))
    this.order = Array.from({ length: n }, (_, i) => i)
    this.active = Array(n).fill(true)
    this.slot = new Array(n).fill(0)
    this.activeCount = n
    this.mode = 'orbit'
    this.focus = null
    this.focusAt = 0
    this.preview = true
    this.hover = null
    this.grab = null
    this.spin = null
    this.press = null
    this.flyer = null
    this.wheelNavAt = 0

    this.phase = 0
    this.phaseV = 0
    this.t = 0
    this.last = 0
    this.mx = 0.5
    this.my = 0.5
    this.tmx = 0.5
    this.tmy = 0.5
    this.pointer = { x: -1e4, y: -1e4, clientX: 0, clientY: 0, inside: false, mouse: false }
    this.hitAt = 0
    this.rect = { left: 0, top: 0 }
    this.ready = false
    this.sortBuffer = Array.from({ length: n }, (_, i) => i)

    this.reassignSlots()
    this.bind()
  }

  // ---- lifecycle -------------------------------------------------------------

  bind() {
    const { stage } = this
    this.onPointerDown = this.onPointerDown.bind(this)
    this.onPointerMove = this.onPointerMove.bind(this)
    this.onPointerUp = this.onPointerUp.bind(this)
    this.onPointerCancel = this.onPointerCancel.bind(this)
    this.onPointerLeave = this.onPointerLeave.bind(this)
    this.onPointerOver = this.onPointerOver.bind(this)
    this.onWheel = this.onWheel.bind(this)
    this.onResize = this.onResize.bind(this)

    stage.addEventListener('pointerdown', this.onPointerDown)
    stage.addEventListener('pointermove', this.onPointerMove)
    stage.addEventListener('pointerup', this.onPointerUp)
    stage.addEventListener('pointercancel', this.onPointerCancel)
    stage.addEventListener('pointerleave', this.onPointerLeave)
    stage.addEventListener('pointerover', this.onPointerOver)
    stage.addEventListener('wheel', this.onWheel, { passive: false })
    // The stage clips its overflow; never let focus() or find-in-page scroll it.
    this.onStageScroll = () => {
      if (stage.scrollTop || stage.scrollLeft) stage.scrollTo(0, 0)
    }
    stage.addEventListener('scroll', this.onStageScroll)
    window.addEventListener('resize', this.onResize)
    document.fonts?.ready.then(() => this.measureZones())
    this.resizeObserver = new ResizeObserver(this.onResize)
    this.resizeObserver.observe(stage)
    this.painter = registerPainter(stage, () => this.tick())
    this.onResize()
  }

  dispose() {
    const { stage } = this
    stage.removeEventListener('pointerdown', this.onPointerDown)
    stage.removeEventListener('pointermove', this.onPointerMove)
    stage.removeEventListener('pointerup', this.onPointerUp)
    stage.removeEventListener('pointercancel', this.onPointerCancel)
    stage.removeEventListener('pointerleave', this.onPointerLeave)
    stage.removeEventListener('pointerover', this.onPointerOver)
    stage.removeEventListener('wheel', this.onWheel)
    stage.removeEventListener('scroll', this.onStageScroll)
    window.removeEventListener('resize', this.onResize)
    this.resizeObserver.disconnect()
    this.painter.dispose()
  }

  get reduced() {
    return this.motion.matches
  }

  wake() {
    this.painter?.invalidate()
  }

  // ---- geometry --------------------------------------------------------------

  onResize() {
    const W = this.stage.clientWidth
    const H = this.stage.clientHeight
    if (!W || !H) return
    const vw = window.innerWidth / 100
    this.narrow = window.innerWidth < NARROW
    this.W = W
    this.H = H
    this.BW = this.narrow ? Math.min(30 * vw, 140) : clamp(12.8 * vw, 130, 230)
    this.BH = this.BW * 1.327
    this.D = this.BW * 0.085
    this.cx = W / 2
    this.cy = 0.53 * H
    this.a = (this.narrow ? 0.5 : 0.42) * W
    this.b = (this.narrow ? 0.42 : 0.43) * H
    this.buildRing()

    const style = this.stage.style
    style.setProperty('--w', `${this.BW.toFixed(2)}px`)
    style.setProperty('--h', `${this.BH.toFixed(2)}px`)
    style.setProperty('--d', `${this.D.toFixed(2)}px`)
    style.setProperty('--stage-h', `${H}px`)
    this.measureZones()

    if (!this.ready) {
      // Intro: everything starts collapsed behind the headline.
      for (const item of this.items) {
        Object.assign(item.p, { x: W / 2, y: 0.45 * H, z: 0, s: 0.15, o: 0, open: 0 })
      }
      if (this.reduced) this.items.forEach((item) => (item.release = 0))
      this.ready = true
    }
    this.wake()
  }

  // Boxes of the headline and subline in stage coordinates, as laid out in
  // orbit mode (layout offsets ignore the grid/focus transforms). Folios that
  // pass behind this text dim so the copy stays legible.
  measureZones() {
    const lockup = this.lockupEl
    if (!lockup) return
    const left = lockup.offsetLeft - lockup.offsetWidth / 2
    const top = lockup.offsetTop - lockup.offsetHeight / 2
    this.zones = [...lockup.querySelectorAll('[data-zone]')].map((el) => ({
      l: left + el.offsetLeft,
      t: top + el.offsetTop,
      r: left + el.offsetLeft + el.offsetWidth,
      b: top + el.offsetTop + el.offsetHeight,
    }))
  }

  /** Share (0..1) of a folio's footprint that lies behind the headline copy. */
  textOverlap(x, y, s) {
    const hw = (this.BW * s) / 2
    const hh = (this.BH * s) / 2
    const area = hw * hh * 4
    let covered = 0
    for (const zone of this.zones) {
      const w = Math.min(x + hw, zone.r) - Math.max(x - hw, zone.l)
      const h = Math.min(y + hh, zone.b) - Math.max(y - hh, zone.t)
      if (w > 0 && h > 0) covered += w * h
    }
    return Math.min(1, covered / area)
  }

  // Superellipse ring |x/a|^4 + |y/b|^4 = 1 (parametric exponent 0.5), sampled
  // at 720 points and parameterised by arc length so folios space evenly.
  buildRing() {
    const xs = new Float64Array(SAMPLES + 1)
    const ys = new Float64Array(SAMPLES + 1)
    const cum = new Float64Array(SAMPLES + 1)
    for (let k = 0; k <= SAMPLES; k += 1) {
      const theta = (k / SAMPLES) * TAU
      const c = Math.cos(theta)
      const s = Math.sin(theta)
      xs[k] = this.cx + this.a * Math.sign(c) * Math.abs(c) ** 0.5
      ys[k] = this.cy + this.b * Math.sign(s) * Math.abs(s) ** 0.5
      if (k > 0) cum[k] = cum[k - 1] + Math.hypot(xs[k] - xs[k - 1], ys[k] - ys[k - 1])
    }
    this.ring = { xs, ys, cum, total: cum[SAMPLES] }
  }

  ringAt(u, out) {
    const { xs, ys, cum, total } = this.ring
    const target = u * total
    let lo = 0
    let hi = SAMPLES
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (cum[mid] < target) lo = mid
      else hi = mid
    }
    const span = cum[hi] - cum[lo] || 1
    const f = (target - cum[lo]) / span
    out.x = xs[lo] + (xs[hi] - xs[lo]) * f
    out.y = ys[lo] + (ys[hi] - ys[lo]) * f
    return out
  }

  reassignSlots() {
    let k = 0
    for (const i of this.order) {
      if (this.active[i]) this.slot[i] = k++
    }
    this.activeCount = k
  }

  /** Active folios in the order they sit on the ring (or grid). */
  activeOrder() {
    return this.order.filter((i) => this.active[i])
  }

  // ---- intents from React -----------------------------------------------------

  setActive(flags) {
    this.active = [...flags]
    this.reassignSlots()
    this.wake()
  }

  setMode(mode) {
    if (mode === this.mode) return
    this.mode = mode
    // Kick every folio so the morph reads as one physical motion.
    for (const item of this.items) {
      item.v.rz += (Math.random() - 0.5) * 360
      item.v.z += 160 + Math.random() * 120
    }
    this.wake()
  }

  setFocus(index) {
    if (index === this.focus) return
    this.focus = index
    this.focusAt = this.t
    this.grab = null
    this.spin = null
    this.hover = null
    if (index !== null) {
      for (const item of this.items) {
        item.flyAngle = Math.atan2(item.p.y - this.H / 2, item.p.x - this.W / 2)
      }
    }
    this.wake()
  }

  setPreview(open) {
    this.preview = open
    this.wake()
  }

  nudge(direction) {
    this.phaseV += direction * 1.4
    this.wake()
  }

  shuffle() {
    const { order } = this
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    this.tilts = this.tilts.map(() => Math.round((Math.random() * 2 - 1) * 18))
    for (const item of this.items) {
      item.v.rz += (Math.random() - 0.5) * 520
      item.v.ry += (Math.random() - 0.5) * 380
      item.v.z += 180 + Math.random() * 140
      item.v.y -= 120 + Math.random() * 160
    }
    this.reassignSlots()
    this.wake()
  }

  /** Fly a 300px thumbnail of folio i along an arc into `targetEl`. */
  fly(index, targetEl, onArrive) {
    const item = this.items[index]
    const stageRect = this.stage.getBoundingClientRect()
    const end = targetEl.getBoundingClientRect()
    const ex = end.left + end.width / 2 - stageRect.left
    const ey = end.top + end.height / 2 - stageRect.top
    const sx = item.p.x
    const sy = item.p.y
    this.flyer = {
      t0: this.t,
      dur: 0.9,
      sx,
      sy,
      cx: (sx + ex) / 2,
      cy: Math.min(sy, ey) - 0.24 * this.H,
      ex,
      ey,
      s0: (this.BW * item.p.s) / 300,
      s1: Math.max(end.height, 12) / 398,
      onArrive,
    }
    if (this.reduced) this.flyer.t0 = -Infinity
    this.flyerEl.style.visibility = 'visible'
    this.wake()
  }

  // ---- pointer ----------------------------------------------------------------

  local(event) {
    return { x: event.clientX - this.rect.left, y: event.clientY - this.rect.top }
  }

  onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (event.target.closest('[data-orbit-ui]')) return
    this.rect = this.stage.getBoundingClientRect()
    const at = this.local(event)
    const folioEl = event.target.closest('.folio')

    if (this.focus !== null) {
      const index = folioEl ? Number(folioEl.dataset.index) : null
      this.press = { kind: index === this.focus ? 'folio' : 'backdrop', x: at.x, y: at.y, id: event.pointerId }
      return
    }

    if (folioEl) {
      const i = Number(folioEl.dataset.index)
      if (!this.active[i]) return
      const item = this.items[i]
      this.grab = {
        i,
        id: event.pointerId,
        offX: at.x - item.p.x,
        offY: at.y - item.p.y,
        startX: at.x,
        startY: at.y,
        x: item.p.x,
        y: item.p.y,
        lastX: at.x,
        lastY: at.y,
        lastT: performance.now(),
        vx: 0,
        vy: 0,
        moved: 0,
      }
      this.stage.setPointerCapture(event.pointerId)
      this.stage.classList.add('is-grabbing')
      event.preventDefault()
    } else {
      this.spin = { id: event.pointerId, lastX: at.x, lastT: performance.now(), startX: at.x, top: at.y < this.cy }
      if (event.pointerType === 'mouse') this.stage.setPointerCapture(event.pointerId)
    }
    this.wake()
  }

  onPointerMove(event) {
    this.rect = this.stage.getBoundingClientRect()
    const at = this.local(event)
    this.pointer.x = at.x
    this.pointer.y = at.y
    this.pointer.clientX = event.clientX
    this.pointer.clientY = event.clientY
    this.pointer.mouse = event.pointerType === 'mouse'
    this.pointer.inside = true
    this.tmx = clamp(at.x / this.W, 0, 1)
    this.tmy = clamp(at.y / this.H, 0, 1)

    const grab = this.grab
    if (grab && event.pointerId === grab.id) {
      const now = performance.now()
      const elapsed = Math.max(1, now - grab.lastT)
      // velocity in px per 60fps frame, lightly smoothed
      grab.vx = grab.vx * 0.55 + ((at.x - grab.lastX) / elapsed) * 16.67 * 0.45
      grab.vy = grab.vy * 0.55 + ((at.y - grab.lastY) / elapsed) * 16.67 * 0.45
      grab.lastX = at.x
      grab.lastY = at.y
      grab.lastT = now
      grab.x = at.x - grab.offX
      grab.y = at.y - grab.offY
      grab.moved = Math.max(grab.moved, Math.hypot(at.x - grab.startX, at.y - grab.startY))
    }

    const spin = this.spin
    if (spin && event.pointerId === spin.id) {
      const now = performance.now()
      const elapsed = Math.max(1, now - spin.lastT) / 1000
      // Folios under the pointer follow the drag: top half and bottom half of
      // the ring travel in opposite screen directions.
      const delta = ((at.x - spin.lastX) / this.W) * 2.4 * (spin.top ? 1 : -1)
      this.phase += delta
      this.phaseV = this.phaseV * 0.5 + (delta / elapsed) * 0.5
      spin.lastX = at.x
      spin.lastT = now
    }

    if (this.press && event.pointerId === this.press.id) {
      this.press.moved = Math.hypot(at.x - this.press.x, at.y - this.press.y)
    }
    this.wake()
  }

  onPointerUp(event) {
    const grab = this.grab
    if (grab && event.pointerId === grab.id) {
      this.grab = null
      this.stage.classList.remove('is-grabbing')
      if (grab.moved < CLICK_SLOP) {
        this.callbacks.onOpen(grab.i)
      } else {
        const item = this.items[grab.i]
        item.v.x = grab.vx * 60
        item.v.y = grab.vy * 60
        this.callbacks.onThrow()
      }
    }
    if (this.spin && event.pointerId === this.spin.id) this.spin = null
    const press = this.press
    if (press && event.pointerId === press.id) {
      this.press = null
      if (!(press.moved >= CLICK_SLOP)) {
        if (press.kind === 'backdrop') this.callbacks.onClose()
        else this.callbacks.onTogglePreview()
      }
    }
    this.wake()
  }

  onPointerCancel(event) {
    if (this.grab && event.pointerId === this.grab.id) {
      this.grab = null
      this.stage.classList.remove('is-grabbing')
    }
    if (this.spin && event.pointerId === this.spin.id) this.spin = null
    if (this.press && event.pointerId === this.press.id) this.press = null
  }

  onPointerLeave(event) {
    if (event.pointerType !== 'mouse' || this.grab) return
    this.pointer.inside = false
    this.tmx = 0.5
    this.tmy = 0.5
    this.setHover(null)
  }

  onPointerOver(event) {
    if (event.pointerType !== 'mouse') return
    const folioEl = event.target.closest('.folio')
    const index = folioEl ? Number(folioEl.dataset.index) : null
    this.setHover(this.focus === null && index !== null && this.active[index] ? index : null)
  }

  // Folios keep moving under a parked mouse (drift, filters, morphs), and that
  // fires no pointer events. Re-hit-test now and then, before this frame's writes.
  retestHover(now) {
    const { pointer } = this
    if (!pointer.inside || !pointer.mouse || this.grab || this.focus !== null || now - this.hitAt < 120) return
    this.hitAt = now
    const el = document.elementFromPoint(pointer.clientX, pointer.clientY)
    const folioEl = el?.closest('.folio')
    const index = folioEl && this.stage.contains(folioEl) ? Number(folioEl.dataset.index) : null
    this.setHover(index !== null && this.active[index] ? index : null)
  }

  setHover(index) {
    if (index === this.hover) return
    this.hover = index
    this.tipSize = null
    this.callbacks.onHover(index)
    this.wake()
  }

  onWheel(event) {
    if (this.focus !== null) {
      // Modal: the wheel steps through folios instead of scrolling the page.
      event.preventDefault()
      const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX
      if (Math.abs(delta) > 24 && performance.now() - this.wheelNavAt > 450) {
        this.wheelNavAt = performance.now()
        this.callbacks.onStep(delta > 0 ? 1 : -1)
      }
      return
    }
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY)
    if (!horizontal && !event.shiftKey) return // vertical wheel scrolls the page
    event.preventDefault()
    const delta = horizontal ? event.deltaX : event.deltaY || event.deltaX
    this.phase += delta * 0.0012
    this.phaseV += delta * 0.004
    this.wake()
  }

  // ---- layouts ----------------------------------------------------------------

  target(i, out) {
    const item = this.items[i]
    const { W, H, BH } = this
    const tilt = this.tilts[i]
    out.z = 0
    out.rx = 0
    out.ry = 0
    out.rz = tilt
    out.s = 1
    out.o = 1
    out.open = 0
    out.dim = 0

    if (this.focus !== null) {
      if (i === this.focus) return this.focusTarget(out)
      const angle = item.flyAngle
      out.x = W / 2 + Math.cos(angle) * 0.62 * W
      out.y = H / 2 + Math.sin(angle) * 0.62 * H
      out.z = -80
      out.s = 0.85
      out.o = 0
      out.rz = tilt * 1.8
      return out
    }

    if (!this.active[i]) {
      out.x = item.p.x
      out.y = H + 1.2 * BH
      out.rz = tilt + 40 * (tilt < 0 ? -1 : 1)
      out.s = 0.85
      out.o = 0
      return out
    }

    if (this.t < item.release) {
      out.x = W / 2
      out.y = 0.45 * H
      out.s = 0.15
      out.o = 0
      return out
    }

    if (this.mode === 'grid') this.gridTarget(i, out)
    else this.orbitTarget(i, out)

    if (this.hover === i && !this.grab) {
      out.z = 70
      out.s *= 1.07
      out.rz *= 0.45
      out.open = 0.06
      out.dim = 0
    }

    const grab = this.grab
    if (grab && grab.i === i) {
      out.x = grab.x
      out.y = grab.y
      out.z = 110
      out.s = 1.1
      out.rz = tilt + clamp(grab.vx * 2.2, -40, 40)
      out.ry = clamp(grab.vx * 3, -45, 45)
      out.rx = clamp(-grab.vy * 3, -45, 45)
      out.dim = 0
    }
    return out
  }

  orbitTarget(i, out) {
    const { W, H, BW, BH } = this
    const item = this.items[i]
    const u = (((this.phase / TAU + this.slot[i] / this.activeCount) % 1) + 1) % 1
    const point = this.ringAt(u, out)
    const ringY = point.y
    let x = point.x
    let y = point.y
    x += (this.mx - 0.5) * -38 * item.depth
    y += (this.my - 0.5) * -26 * item.depth
    if (!this.reduced) y += Math.sin(this.t * 0.7 + i * 1.7) * 5

    // Top clearance: crossing top centre, a folio rises no higher than
    // 0.17H + 0.35BH and shrinks, so the search bar and telemetry stay clear.
    let s = 1
    const limit = 0.17 * H + 0.35 * BH
    if (y < limit) {
      const near = smoothstep(clamp(1 - Math.abs(x - W / 2) / (0.2 * W), 0, 1))
      y += (limit - y) * near
      s *= 1 - 0.25 * near
    }

    // Cursor repel (never the folio under the pointer).
    if (this.pointer.inside && !this.grab && this.hover !== i) {
      const dx = x - this.pointer.x
      const dy = y - this.pointer.y
      const d = Math.hypot(dx, dy)
      const reach = 1.25 * BW
      if (d > 0.001 && d < reach) {
        const push = (1 - d / reach) * 0.35 * BW
        x += (dx / d) * push
        y += (dy / d) * push
      }
    }

    out.x = x
    out.y = y
    out.s = s
    // Behind the headline copy a folio goes unlit, like an inactive row: an
    // ink overlay, not transparency, so its inner pages never show through.
    out.dim = 0.68 * smoothstep(clamp(this.textOverlap(x, y, s) * 2.4, 0, 1))
    out.z = ((ringY - this.cy) / this.b) * 24
    out.rz = this.tilts[i] + (this.reduced ? 0 : Math.sin(this.t * 0.5 + i * 1.3) * 2.2)
    out.rx = (this.my - 0.5) * -16
    out.ry = (this.mx - 0.5) * 22
    return out
  }

  gridTarget(i, out) {
    const { W, H, BW, BH } = this
    const item = this.items[i]
    const n = this.activeCount
    const cols = this.narrow ? 3 : 6
    const rows = Math.ceil(n / cols)
    const scale = Math.min(0.78, (0.24 * H) / BH, (0.56 * H) / (rows * BH * 1.12), (0.94 * W) / (cols * BW * 1.18))
    const cellW = BW * scale * 1.18
    const cellH = BH * scale * 1.12
    const slot = this.slot[i]
    const row = Math.floor(slot / cols)
    const col = slot % cols
    const inRow = Math.min(cols, n - row * cols)
    out.x = W / 2 + (col - (inRow - 1) / 2) * cellW + (this.mx - 0.5) * -10 * item.depth
    out.y = 0.66 * H + (row - (rows - 1) / 2) * cellH + (this.my - 0.5) * -8 * item.depth
    out.s = scale
    out.z = 0
    out.rz = this.tilts[i] * 0.1
    out.rx = (this.my - 0.5) * -8
    out.ry = (this.mx - 0.5) * 12
    return out
  }

  focusTarget(out) {
    const { W, H, BW, BH } = this
    let s
    let x
    let y
    if (this.narrow) {
      s = Math.min(1.6, (0.29 * H) / BH, (W - 32) / (BW * 1.95))
      x = W / 2 + BW * s * 0.46 // centre the open spread, spine on the axis
      y = 0.265 * H
    } else {
      s = Math.min(1.6, (0.56 * H) / BH)
      x = Math.max(BW * s * 1.5 + 30, 0.53 * W - (BW * s) / 2 - 24)
      y = 0.5 * H
    }
    out.x = x + (this.mx - 0.5) * -12
    out.y = y + (this.my - 0.5) * -8
    out.z = 120
    out.s = s
    out.rz = 0
    out.ry = -12 + (this.mx - 0.5) * 8
    out.rx = (this.my - 0.5) * -6
    out.o = 1
    // The cover swings open 650ms after the folio arrives (at once with reduced motion).
    const settled = this.reduced || this.t - this.focusAt > 0.65
    out.open = settled ? (this.preview ? 0.92 : 0.08) : 0
    return out
  }

  // ---- frame ------------------------------------------------------------------

  tick() {
    if (!this.ready) return false
    const now = performance.now()
    const dt = Math.min(DT_MAX, this.last ? (now - this.last) / 1000 : 1 / 60)
    this.last = now
    this.rect = this.stage.getBoundingClientRect()
    this.retestHover(now)
    const reduced = this.reduced
    this.t += dt

    const ease = reduced ? 1 : 1 - Math.pow(0.0005, dt)
    this.mx += (this.tmx - this.mx) * ease
    this.my += (this.tmy - this.my) * ease

    if (!this.spin) this.phaseV *= Math.pow(0.93, dt * 60)
    this.phase += (reduced ? 0 : DRIFT * dt) + this.phaseV * dt

    let moving = false
    const h = dt / SUBSTEPS
    this.items.forEach((item, i) => {
      const target = this.target(i, item.target)
      const { p, v } = item
      const grabbed = this.grab?.i === i
      if (reduced) {
        for (const key of KEYS) {
          p[key] = target[key]
          v[key] = 0
        }
      } else {
        for (let step = 0; step < SUBSTEPS; step += 1) {
          for (const key of KEYS) {
            if (grabbed && (key === 'x' || key === 'y')) continue
            const [k, c] = SPRINGS[key]
            v[key] += (k * (target[key] - p[key]) - c * v[key]) * h
            p[key] += v[key] * h
          }
        }
        if (grabbed) {
          v.x = this.grab.vx * 60
          v.y = this.grab.vy * 60
          p.x = target.x
          p.y = target.y
        }
        if (!moving) moving = Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.rz) + Math.abs(v.s) * 100 > 0.5
      }
      this.write(i)
    })

    this.sortDepth()
    this.positionTooltip()
    this.updateFlyer()
    this.updateMini(reduced)
    // With normal motion the shared loop runs while the hero is visible anyway;
    // under reduced motion only keep frames coming while something is in flight.
    return Boolean(this.flyer) || (!reduced && moving)
  }

  write(i) {
    const { p } = this.items[i]
    const el = this.folioEls[i]
    const { BW, BH } = this
    const opacity = clamp(p.o, 0, 1)
    const shown = opacity > 0.005
    if (shown !== this.items[i].shown) {
      this.items[i].shown = shown
      el.style.visibility = shown ? 'visible' : 'hidden'
    }
    el.style.transform =
      `translate3d(${(p.x - BW / 2).toFixed(2)}px, ${(p.y - BH / 2).toFixed(2)}px, ${p.z.toFixed(2)}px) ` +
      `rotateZ(${p.rz.toFixed(2)}deg) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) scale(${p.s.toFixed(4)})`
    el.style.setProperty('--o', opacity.toFixed(3))
    el.style.setProperty('--open', clamp(p.open, 0, 1).toFixed(4))
    el.style.setProperty('--dim', clamp(p.dim, 0, 0.9).toFixed(3))
    el.style.setProperty('--gx', `${(p.ry * 2.4).toFixed(1)}px`)

    // Floor shadow: sits under the folio, drifts away and fades as it lifts.
    const shadow = this.shadowEls[i]
    const lift = Math.max(0, p.z)
    const sw = BW * 0.92
    const sh = BW * 0.16
    const scale = p.s * (1 + lift / 320)
    shadow.style.transform =
      `translate3d(${(p.x - sw / 2).toFixed(2)}px, ${(p.y + (BH * p.s) / 2 - sh / 2 + 6 + lift * 0.22).toFixed(2)}px, 0) ` +
      `scale(${scale.toFixed(4)})`
    shadow.style.opacity = (opacity * clamp(0.9 - lift / 240, 0.18, 0.9)).toFixed(3)
  }

  sortDepth() {
    const { items } = this
    const order = this.sortBuffer
    order.sort((a, b) => items[a].p.z - items[b].p.z || a - b)
    for (let rank = 0; rank < order.length; rank += 1) {
      const i = order[rank]
      if (items[i].rank !== rank) {
        items[i].rank = rank
        this.folioEls[i].style.zIndex = String(rank + 1)
      }
    }
  }

  positionTooltip() {
    const tip = this.tooltipEl
    if (!tip || this.hover === null || this.grab || this.focus !== null) return
    // Measured once per hover (React has rendered its text by the next frame).
    if (!this.tipSize) this.tipSize = { width: tip.offsetWidth, height: tip.offsetHeight }
    const { width, height } = this.tipSize
    const x = clamp(this.pointer.x + 18, 8, this.W - width - 8)
    const y = clamp(this.pointer.y + 22, 8, this.H - height - 8)
    tip.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
  }

  updateFlyer() {
    const flyer = this.flyer
    if (!flyer) return
    const u = clamp((this.t - flyer.t0) / flyer.dur, 0, 1)
    const e = easeInOut(u)
    const inv = 1 - e
    const x = inv * inv * flyer.sx + 2 * inv * e * flyer.cx + e * e * flyer.ex
    const y = inv * inv * flyer.sy + 2 * inv * e * flyer.cy + e * e * flyer.ey
    const s = flyer.s0 + (flyer.s1 - flyer.s0) * easeInOut(clamp(u * 1.15, 0, 1))
    this.flyerEl.style.transform = `translate3d(${(x - 150).toFixed(1)}px, ${(y - 199).toFixed(1)}px, 0) rotate(${(-16 * e).toFixed(2)}deg) scale(${s.toFixed(4)})`
    this.flyerEl.style.opacity = (u < 0.82 ? 1 : 1 - ((u - 0.82) / 0.18) * 0.7).toFixed(3)
    if (u >= 1) {
      this.flyer = null
      this.flyerEl.style.visibility = 'hidden'
      flyer.onArrive()
    }
  }

  updateMini(reduced) {
    const mini = this.mini
    if (!mini || reduced) return
    const period = 2.6
    const flip = 0.62
    const cycle = Math.floor(this.t / period)
    const local = this.t - cycle * period
    const f = clamp((local - (period - flip)) / flip, 0, 1)
    mini.el.style.transform = `rotateY(${((cycle + easeInOut(f)) * 180).toFixed(2)}deg)`
    if (cycle !== mini.cycle) {
      mini.cycle = cycle
      const n = this.covers.length
      const even = cycle % 2 === 0
      this.paintMiniFace(mini.front, this.covers[(even ? cycle : cycle + 1) % n])
      this.paintMiniFace(mini.back, this.covers[(even ? cycle + 1 : cycle) % n])
    }
  }

  paintMiniFace(face, cover) {
    if (!face || face.dataset.src === cover.image) return
    face.dataset.src = cover.image
    face.style.backgroundColor = cover.color
    const img = face.querySelector('img')
    if (img) img.src = cover.image
  }
}

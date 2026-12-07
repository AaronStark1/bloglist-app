# BlogList 40-Second Motion Design Showreel Prompt

You are a world-class motion designer and deterministic rendering engineer working inside **`bloglist-app`** (`/Users/aaron.correya/Development/bloglist-app` on branch `revamp/geometric-dark-ui`).

Create a **40-second motion design showreel** (`1920×1080`, 60 fps, 120 BPM) built specifically for **BlogList** — an architectural dark editorial index of engineering essays, systems notes, and software craft.

> **One-shot run:** Start your reply by naming the single visual concept in one line and laying out the beat-by-beat storyboard (Bars 1–20 / Beats 0–80), then build and render the entire pipeline autonomously without stopping to ask questions, and deliver the final MP4s at the end.
> **Do not modify any app source code** (`app.js`, `controllers/`, `models/`, `client/src/`, `dist/`). Everything lives under `showreel/` (with finished video deliverables in `docs/reel/`).

---

## 1. Inspect First (App Assets + Sibling Reel Pipelines)

Before writing code, inspect:
1. **This app's visual system & real assets (use these directly — never invent stock assets):**
   - `client/src/styles/tokens.css` (exact palette & typography rules)
   - `client/public/favicon.svg` (the twin Bone/Ember mark: `#e9ede6` left block + `#e44b3c` right block on `#070908`)
   - `client/src/components/Wordmark.jsx` (`Blog` in `#e9ede6`, `List` in `#e44b3c`)
   - `client/src/orbit/folios.js`, `utils/seed-data.json`, and `client/public/blog-covers/` (the 12 real curated engineering essays and their cover art: `choose-boring-technology.jpg`, `a-complete-guide-to-useeffect.png`, `practical-typography.jpg`, `learnable-programming.png`, `canonical-string-reduction.jpg`, and the 7 architectural SVG diagrams)
   - `client/node_modules/@fontsource/unbounded` and `client/node_modules/@fontsource/manrope` (use these bundled `.woff2` files locally — zero network calls during capture)
2. **Sibling repo showreel inspirations (read-only — borrow engineering patterns, do NOT copy their aesthetic or modify their files):**
   - `/Users/aaron.correya/Development/trailsnack/showreel/`: pure stateless `window.seek(t)` rendering, `120 BPM / 40 s` pacing, deterministic pairwise-summed Web Audio stems (`OfflineAudioContext` -> `-14 LUFS`), and `ffmpeg tmix=frames=3` motion blur.
   - `/Users/aaron.correya/Development/el-conceptz/showreel/reel.html`: single self-contained HTML showreel driven entirely by `window.seek(t)` where one brand geometry (there a square, here **BlogList's twin-pane Bone/Ember folio & 1px ember seam**) continuously transforms from scene to scene and loops back into the brand mark.
   - `/Users/aaron.correya/Development/resume-builder-react-jsonserver/showreel/render.mjs`: Playwright multi-page parallel rendering, `--beats` contact-sheet preflight check, `--at` / `--range` debug flags, BT.601→BT.709 color tagging, and `ebur128`/`loudnorm` audio mastering.
   - `/Users/aaron.correya/Development/bookstore/docs/prompts/reel.md`: editorial book/folio spine & turning-page motion discipline, match-cut continuity, and compressed README web cut (`<= 9.4 MB`).

---

## 2. Direction & Visual Rules

- **Single Visual Concept (commit to this and name it in 1 line before building):**
  > *The BlogList twin-pane mark (`Blog` in bone, `List` in ember, divided by a 1px reading seam) unfolds from a single ember hairline into kinetic engineering headlines, folds into ruled essay slips and 3D orbiting blog folios, plots live endorsement telemetry, and snaps back into the twin-pane mark at 40.00 s so it loops.*
- **Continuity Rule:** Every shot is physically built out of the previous one. Lines, folio edges, typography, and ember markers transform directly into the next scene instead of cutting or fading.
- **Palette (strictly the app's Geometric Dark tokens — zero extra hues):**
  - Grounds: `#070908` (`--ink`), `#0d1110`, `#101412`
  - Primary Bone: `#e9ede6`, Secondary Bone: `#dfe4dd`, Mist: `#a9b5b2`
  - Single Chroma Accent (Ember): `#e44b3c`
  - Hairlines: `rgba(233, 237, 230, .16)` and `rgba(233, 237, 230, .08)`
- **Typography:**
  - `Unbounded` (weight `600`) as the primary showreel display & kinetic typeface (matching the app's headlines, wordmark, and large numerals at `-0.05em` / `-0.075em` tracking).
  - `Manrope` (`300` / `500`) strictly for small secondary UI telemetry / uppercase `0.2em` index labels where matching the real BlogList UI (keep the typographic hierarchy unmistakable and unified around `Unbounded`).
- **Camera Language:**
  - One disciplined editorial/architectural camera: crisp planar pushes, orthographic-to-1900px perspective tilts, and beat-locked sliding translations. No shaky handheld, no frantic whip-zoom chaos.
- **Banned (verify zero occurrences by code review & visual inspection):**
  - Particle bursts, glows (`box-shadow`, `shadowBlur`, CSS radial glow halos), lens flares, camera shake, RGB split / chromatic aberration, opacity crossfades between scenes, generic multi-stop gradients, bouncy overshoot easing (`cubic-bezier(.34,1.56,.64,1)`), holds longer than `0.5 s` (1 beat), or template-looking UI mockups.

---

## 3. Structure: 40.0 s at 120 BPM (20 Bars, 80 Beats)

- **Tempo:** **120 BPM** -> `0.50 s` per beat, `2.00 s` per 4/4 bar -> **20 bars = 40.00 s**.
- **Beat Rule:** Something transforms, advances, illuminates, or settles on **every beat** (`t = 0.0, 0.5, 1.0, ..., 39.5`). No static hold > `0.50 s`.
- **Equal Screen Share across All 5 Disciplines:**

| Bars | Time | Role | BlogList Motion Choreography (Every Shot Flows from the Last) |
|---|---|---|---|
| **Bar 1** | `0.0–2.0s` | **Hook** (4 beats) | `#070908` frame. `0.0s`: the twin-pane mark (`#e9ede6` / `#e44b3c`, matching `t = 40.0s`) unzips vertically along its center `1px` seam -> stretches across `1920px` as the ember reading rule -> `clip-path` wipes **`BLOG` / `LIST`** (`Unbounded 600`) above and below the rule; `1.5s`: rule pivots cleanly to become the first thesis baseline. |
| **Bars 2–5** | `2.0–10.0s` | **1. Kinetic Type** (8.0 s / 16 beats) | The baseline rule drives per-word `Unbounded` mask-rises & left-to-right `clip-path` ink wipes of BlogList's core thesis (*"GOOD WRITING OUTLIVES THE STACK"* · *"LOG ONCE · ENDORSE · ANNOTATE"*). Words slide along the rule, push the prior phrase off-frame on the beat, and expand the ember highlight bar (`List` -> thesis clause -> rule frame). |
| **Bars 6–9** | `10.0–18.0s` | **2. Shape Morphing** (8.0 s / 16 beats) | The `1px` ember rule splits into horizontal hairline index dividers (`rgba(233,237,230,.16)`). Those hairlines morph geometrically into the 4 category tabs (`SYSTEMS` · `LANGUAGES` · `DESIGN` · `CRAFT`), expand into ruled essay strips (*Choose Boring Technology*, *Parse, don't validate*, *How Complex Systems Fail*, *Practical Typography*), and fold their left/right edges (`0px` radii) into vertical essay folio spines with real cover imagery from `client/public/blog-covers/`. |
| **Bars 10–13** | `18.0–26.0s` | **3. 2D-to-3D Moment** (8.0 s / 16 beats) | A flat 2D essay folio rotates into `perspective(1900px)` 3D (`rotateY`, `rotateX`, `translateZ`), spawns the full **12 real blog folios** from `client/public/blog-covers/` onto the superellipse orbit ring, orbits smoothly with beat-synced depth swaps, and swings one featured folio cover open (`-158deg` on its left hinge) to reveal its `#e9ede6` interior page (`author`, `domain`, `readMinutes`, reader comment), before rotating orthogonally back flat to 2D. |
| **Bars 14–17** | `26.0–34.0s` | **4. Data & UI Moment** (8.0 s / 16 beats) | The open folio's interior rule lines expand full-screen into BlogList's **Endorsement Trace & Ruled Ledger**: left column illuminates real seed entries beat-by-beat (`Choose Boring Technology · 31`, `How Complex Systems Fail · 27`, `The Wrong Abstraction · 22`, `Parse, don't validate · 18`, `A Complete Guide to useEffect · 13`, with contributor handles `@aokafor`, `@treyes`, `@ihalvorsen`, `@pnatarajan`); right column draws the piecewise `#e44b3c` `TracePlot` polyline (`000 → 166` endorsements) locked mathematically to each beat and row! |
| **Bars 18–19** | `34.0–38.0s` | **Build + Strongest Climax** (Bar 18 riser -> Bar 19 full bar) | **Bar 18 (`34.0–36.0s`):** Riser tightens the ledger rows into a 6×2 geometric matrix as the 12 covers pull rapidly inward. **Bar 19 (`36.0–38.0s`, Last Full Bar):** Pure mechanical precision climax — all 12 real engineering blog covers lock into the 6×2 index grid with zero glow/particles, the ember trace cuts cleanly across the mid-seam, covers ripple open `-158deg` left-to-right across Beats 72–75 exposing all 12 essays/authors/likes simultaneously, then snap shut onto the central vertical reading seam. |
| **Bar 20** | `38.0–40.0s` | **5. End Title & Loop** (Final bar / half-bar close) | `38.0–39.0s`: The collapsed seam parts into **`BlogList`** (`Blog` bone, `List` ember) + `CURATED ENGINEERING WRITING` (`Manrope 500`, `0.2em` tracking). `39.0–40.0s` (**final half-bar**): typography clips cleanly inward into the twin-pane Bone/Ember mark (`favicon.svg` geometry) centered on `#070908` so **`t = 40.00` is pixel-identical to `t = 0.00`**. |

---

## 4. Technical Build Pipeline (`showreel/`)

Create `showreel/` (with `showreel/.gitignore` ignoring `node_modules/` and `out/`):
```text
showreel/
  package.json        # playwright-core, ffmpeg-static
  .gitignore          # node_modules/  out/
  reel.html           # 1920×1080 single self-contained HTML showreel with window.seek(t) + window.renderAudio()
  render.mjs          # HTTP local server, Playwright 60fps×3 subframes, tmix, --beats, --at, --range, audio mux & loudnorm
docs/reel/
  bloglist-showreel.mp4       # Master 1920×1080, 60 fps, 40.00 s, H.264 High + AAC 48kHz
  bloglist-showreel-web.mp4   # Compressed 1280×720, 30 fps web cut (<= 9.4 MB)
  bloglist-showreel-poster.jpg # High-impact 1920×1080 poster frame
```

### Mandatory Implementation Requirements
1. **Single Self-Contained HTML (`showreel/reel.html`) at `1920×1080`:**
   - **Zero CSS animations, zero CSS transitions, zero `setTimeout`/`setInterval`, zero mutable state between frames.**
   - **`window.seek(t)`** (`0 <= t <= 40`) computes **100% of every element's style, transform, clip-path, canvas/SVG geometry, opacity, and text readout purely as a deterministic function of `t`**. Calling `seek(12.5)` then `seek(2.0)` then `seek(12.5)` must produce identical output.
   - Include `?play` / `?scrub` convenience controls ONLY when opened manually in a browser tab (disabled automatically or hidden at capture time so rendered frames have zero debug chrome).
   - Wait for `document.fonts.ready` and all 12 `<img>` covers from `/blog-covers/...` to be `complete && naturalWidth > 0` before setting `window.__ready = true`.
2. **Pure Time-Based Easing & Velocity Blur:**
   - Write analytical **critically-damped / slightly underdamped spring** (no bouncy multi-oscillation wobble!) and **exponential easing** (`expOut(u)`, `expInOut(u)`, `spring(u, k)`) as pure functions of normalized segment time `u`.
   - On fast translations/swipes/morphs, compute directional velocity `(dx/dt, dy/dt)` analytically or via `t ± eps` and apply subtle **directional motion blur** (e.g., SVG directional `<feGaussianBlur stdDeviation="bx,by">` or CSS directional blur scaled strictly by velocity magnitude along the axis of travel — zero blur when still) in addition to `ffmpeg`'s subframe `tmix`.
3. **Deterministic Web Audio Soundtrack (`OfflineAudioContext` → WAV):**
   - Implement inside `window.renderAudio()` (in `reel.html`, or imported cleanly) using **`OfflineAudioContext(2, 40 * 48000, 48000)`** with a seeded PRNG and deterministic voice summing.
   - **Musical design (fitting BlogList's austere Geometric Dark craft):** Minimal architectural percussion + analog dry pulse at **120 BPM**:
     - Crisp dry sub/analog **kick on every beat** (`0.0, 0.5, ..., 39.5`).
     - Soft **editorial page/card flick** (short shaped filtered-noise impulse) & dry **hit on every scene transformation** (`2.0, 10.0, 18.0, 26.0, 34.0, 36.0, 38.0`).
     - Subtle **indexed click / key ticks** on data row reveals (`26.0–34.0`) and folio flips (`18.0–26.0`, `36.0–38.0`).
     - **Filtered riser** across Bar 18 (`34.0–36.0 s`) landing cleanly on the Bar 19 (`36.0 s`) peak impact.
     - Fade tail cleanly to digital zero by `40.00 s` (no click at loop boundary).
   - Export base64 / WAV (`40.00 s`, 48 kHz stereo), measure with `ffmpeg -af ebur128=peak=true`, and normalize with two-pass `loudnorm` to **`-14 LUFS` integrated, true peak `<= -1.0 dBTP`**.
4. **Playwright 60 fps × 3 Subframes + `ffmpeg tmix` Render (`showreel/render.mjs`):**
   - Serve `showreel/`, `client/public/blog-covers/`, and `client/node_modules/@fontsource/{unbounded,manrope}` over `127.0.0.1` (zero external network traffic).
   - Implement `--beats` mode first: capture all **81 beat frames** (`t = 0.0, 0.5, ..., 40.0`) at full `1920×1080` and assemble numbered contact sheets (`out/beats-*.jpg`).
   - **MANDATORY PRE-FLIGHT VISUAL REVIEW:** Inspect every generated beat contact sheet yourself using image/file inspection BEFORE doing the full 60 fps render! Fix any frame that is cluttered, off-beat, clipped, low-contrast, static across two consecutive beats, or where `t = 0.0` does not match `t = 40.0`, and re-verify `--beats`.
   - Full render: `2,400` output frames (`60 fps × 40.0 s`), `3` subframes per frame (`t - 1/240`, `t`, `t + 1/240` — i.e., `7,200` subframes using parallel Playwright browser pages/workers for speed), piped or fed into `ffmpeg` with `tmix=frames=3:weights='1 1 1'`, BT.601→BT.709 color tagging (`-colorspace bt709 -color_primaries bt709 -color_trc bt709`), `libx264 -preset slow -crf 20 -pix_fmt yuv420p -movflags +faststart`, muxed with mastered WAV (`-c:a aac -b:a 192k`).
   - Also output a `1280×720` `30 fps` web cut (`docs/reel/bloglist-showreel-web.mp4`, `<= 9.4 MB`) and `docs/reel/bloglist-showreel-poster.jpg`, and verify all outputs (`ffprobe` duration `40.00 s`, resolution `1920×1080`, `60 fps`, `ebur128` loudness, byte-identical determinism check on sampled timestamps, and `frame(0.0)` == `frame(40.0)` visual comparison).

---

## 5. Report Back With
1. The **1-line visual concept** & **beat-by-beat storyboard** (placed at the top of your run/report).
2. Confirmation of your `--beats` visual inspection & what you refined before final render.
3. Exact paths, durations, file sizes, and `ebur128` LUFS/dBTP measurements of the generated `docs/reel/bloglist-showreel.mp4` (and web cut + poster).

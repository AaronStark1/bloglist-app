# 3D Blog-Orbit Hero Animation Specification (Geometric Dark Adaptation)

You are adding an interactive **3D Blog-Orbit Hero** to the existing `bloglist-app` on branch `revamp/geometric-dark-ui`, adapting the Folio Room 3D spring-physics orbit/grid/focus interaction to **engineering blogs** while preserving the app's existing **Geometric Dark** visual system.

---

## 1. Preserve the Existing App Style & Architecture
Inspect the current frontend before writing code (`client/src/styles/tokens.css`, `base.css`, `landing.css`, `shell.css`, `views.css`, `client/src/views/Landing.jsx`, `client/src/components/TopBar.jsx`, `utils/seed-data.json`).

**Do NOT replace the app's aesthetic with Folio Room's warm-paper theme.** Keep every core rule of the existing Geometric Dark system:
- **Palette (use existing CSS tokens from `tokens.css`):**
  - Grounds: `--ink: #070908`, `--ground-2: #0d1110`, `--ground-3: #101412` (never `#f4f1ea` paper).
  - Text: `--bone: #e9ede6`, `--bone-2: #dfe4dd`, `--mist: #a9b5b2`.
  - Single chroma accent: `--ember: #e44b3c` (strictly rationed to signal: active filter/mode, primary CTA, highlight numerals, reading-list counter bump, endpaper/spine accent).
  - Hairlines: `--rule: rgba(233, 237, 230, .16)` and `--rule-faint: rgba(233, 237, 230, .08)`.
- **Typography:** Keep `Unbounded` (600) for headlines, folio titles, and numerals, and `Manrope` (300/500) for body (`15px/1.6`) and uppercase `.2em` furniture. Do not switch to `Inter Tight` / `Inter`.
- **Sharp Geometry:** Keep `border-radius: 0` across all UI controls (search bar, category chips, orbit/grid toggle, reading-list pill/trigger, focus panel buttons, tooltips, toast, and close/nav buttons). Only the 3D physical folio cover corners may keep a subtle hardcover bevel (`1px 3px 3px 1px`) if needed for 3D realism, or `0px`. Replace Folio Room's warm brown floor shadow with dark grounding (`rgba(0, 0, 0, .65)`).
- **Keep Existing Routes & Lower Landing Bands Intact:**
  - `/login`, `/blogs`, `/blogs/:id`, `/users`, `/users/:id`, and `TopBar` must remain untouched in behavior and styling.
  - **CRITICAL — Do NOT apply `html, body { height: 100%; overflow: hidden }` globally.** Doing so would break scrolling to the rest of `Landing.jsx` (the Wipe, Data Curve, Polar Forms, Ruled Index, and FAQ bands) and break scrolling in `/blogs`.
  - Instead, mount the 3D Blog-Orbit experience as the opening `100svh` hero stage (`position: relative; height: calc(100svh - var(--bar-h)); min-height: 620px; overflow: hidden; touch-action: pan-y`) at the top of `Landing.jsx` (replacing or leading into the existing `HeroStage`), and only lock `document.body` scroll while a 3D blog is open in **Focus mode**.
  - Let pointer-drag on empty space, arrow buttons, and horizontal/Shift+wheel spin the orbit (`phaseV`), without hijacking normal vertical page scrolling down to the rest of the landing page. (Inside Focus mode, wheel/Esc/backdrop behave cleanly as modal focus controls.)

---

## 2. Research & Curate 12 Real Engineering Blogs (with Real Images)
Replace the 12 invented design books and Higgsfield book-cover URLs with **12 featured engineering blogs**, grounded in `utils/seed-data.json` (and enriched at runtime with live `/api/blogs` counts/IDs when available, matching by normalized title/URL).

Organize the 12 blogs into **4 categories × 3 blogs each** (e.g. `Architecture`, `Systems`, `Craft`, `Testing` — or `Systems`, `Architecture`, `Design & Type`, `Testing & Craft`), using classic & canonical entries from `utils/seed-data.json` such as:
1. **Choose Boring Technology** — Dan McKinley (`https://mcfunley.com/choose-boring-technology`)
2. **How Complex Systems Fail** — Richard I. Cook (`https://how.complexsystems.fail/`)
3. **Notes on Distributed Systems for Young Bloods** — Jeff Hodges (`https://www.somethingsimilar.com/2013/01/14/notes-on-distributed-systems-for-young-bloods/`)
4. **Parse, don't validate** — Alexis King (`https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/`)
5. **The Wrong Abstraction** — Sandi Metz (`https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction`)
6. **What Color is Your Function?** — Bob Nystrom (`https://journal.stuffwithstuff.com/2015/02/01/what-color-is-your-function/`)
7. **A Complete Guide to useEffect** — Dan Abramov (`https://overreacted.io/a-complete-guide-to-useeffect/`)
8. **Practical Typography** — Matthew Butterick (`https://practicaltypography.com/`)
9. **Learnable Programming** — Bret Victor (`https://worrydream.com/LearnableProgramming/`)
10. **Mocks Aren't Stubs** — Martin Fowler (`https://martinfowler.com/articles/mocksArentStubs.html`)
11. **First class tests** — Robert C. Martin (`https://blog.cleancoder.com/uncle-bob/2017/05/05/TestDefinitions.html`)
12. **Canonical string reduction** — Edsger W. Dijkstra (`https://www.cs.utexas.edu/~EWD/transcriptions/EWD08xx/EWD808.html`)

### Image Research & Resilience Requirements
- **Research each blog URL directly** (fetch/inspect its live HTML, OpenGraph `og:image`, Twitter card image, or prominent inline diagram/hero graphic from the linked article itself).
- Where a direct blog URL has a strong canonical image/diagram (e.g., Bret Victor's *Learnable Programming* interactive visualizations, Dan Abramov's *overreacted.io* illustrations, Martin Fowler's *Mocks Aren't Stubs* sequence diagrams, Matthew Butterick's *Practical Typography* specimen graphics, Dan McKinley's *Choose Boring Technology* slides/diagrams, Bob Nystrom's *What Color is Your Function* color diagrams), use that **actual blog image** (or download verified local copies into `client/public/blog-covers/` so there are zero CORS/hotlink failures or broken requests in production).
- For minimal text-only classic essays that have no `og:image` or hero image (e.g., Dijkstra's EWD transcriptions or Cook's *How Complex Systems Fail*), research relevant editorial/archival imagery or craft a crisp, high-resolution architectural SVG/canvas diagram cover stored locally in `client/public/blog-covers/` reflecting the essay's thesis.
- **Every 3D folio cover must be fault-tolerant:** paint the folio's cover colour behind the `<img>`, render a clean typographic/editorial overlay (domain + short title + issue code) or `onError` fallback so a broken image icon never appears under any network condition.
- Keep cover/spine/endpaper palettes harmonious with Geometric Dark (muted obsidian/slate/graphite/olive/bone/off-white covers, dark spines, and `#e44b3c` or `#dfe4dd` endpaper accents rather than neon candy colors).
- Per-blog metadata for each of the 12 folios:
  - `id`, `title`, `author`, `domain`, `url`, `category`, `readMinutes` (e.g. `14 min`), `year`, `likes` (synced with live `/api/blogs` if loaded, else seed value), `note` (concise editorial summary + real reader comment from `seed-data.json`), `coverColor`, `spineColor`, `endpaperColor`, `image`, `tilt` (`[-16, 12, -8, 15, -13, 9, -18, 11, -6, 17, -12, 7]`), and `seed = Math.sin(i * 91.7) * 0.5 + 0.5`.

---

## 3. The 3D Blog Folio (Pure CSS 3D)
Render each of the 12 blogs as a physicalized 3D monograph/folio (`.folio > .b3d`, `transform-style: preserve-3d`, inside `#orbit-stage` with `perspective: 1900px` and `touch-action: none` on the interactive 3D layer):
- **Sizes:**
  - Desktop width `BW = clamp(130px, 12.8vw, 230px)`; mobile (`<760px`) `min(30vw, 140px)`.
  - Height `BH = BW * 1.327`, depth `D = BW * 0.085`.
- **Faces (centered with negative margins):**
  - **Front:** `translateZ(D/2) rotateY(calc(var(--open) * -158deg))`, `transform-origin: left`. Contains `.cv` (cover color + researched blog image + subtle left hinge crease `1.6%` wide at `3.2%` from left + moving `115deg` specular sheen with `soft-light` blend translated by `--gx` from tilt). Reverse face `.inside` shows the endpaper color.
  - **Page 1 (`.page1`):** `translateZ(calc(D/2 - 1.5px))`, `#e9ede6` or `#101412` editorial paper with inner gutter shadow; prints the category label (`Manrope 500` uppercase), blog title (`Unbounded 600`), note/excerpt, author, read time & likes, and year, all scaled cleanly relative to `--w`.
  - **Back:** `rotateY(180deg)` in spine color.
  - **Spine:** `rotateY(-90deg) translateZ(calc(var(--w) / 2))` in spine color with highlight gradient and subtle vertical domain/year mark.
  - **Fore-edge, top, and bottom:** fine `1px`/`2px` `repeating-linear-gradient` page stripes (`rgba(233,237,230,.85)` / `rgba(169,181,178,.28)`).
  - **Floor shadow:** separate blurred floor shadow (`rgba(0, 0, 0, .55)`, `blur(16px)`) shifting away and fading as `z` increases.

---

## 4. Spring Physics, Orbit, Grid & Drag-to-Throw
Implement all motion in **one `requestAnimationFrame` loop** (4 substeps per frame, `dt` capped at `0.033`):
- **Spring state per folio (`p` & `v`):** `x, y, z, rx, ry, rz, s, o, open`.
  - Stiffness: `x/y: 120`, `z: 140`, `rx/ry: 160`, `rz: 120`, `s: 170`, `o: 90`, `open: 110`.
  - Damping: `x/y: 17`, `z: 20`, `rx/ry: 18`, `rz: 15`, `s: 21`, `o: 19`, `open: 20`.
  - Transform: `translate3d(x - BW/2, y - BH/2, z) rotateZ(rz) rotateX(rx) rotateY(ry) scale(s)`.
  - Depth-sort `zIndex` by `p.z` each frame.
- **Orbit (Default Layout):**
  - Superellipse ring (`exponent = 0.5`, radii `0.42W × 0.43H` around `(W/2, 0.53H)`), sampled at `720` points and **arc-length parameterized** so active folios space evenly at `phase / (2π) + k / n`.
  - Continuous drift `phase` at `0.035 rad/s`; empty-space pointer drag spins `phaseV` (decay `0.93` per frame).
  - **Top clearance:** folios crossing top center (`|x - W/2| < 0.2W`) rise up to `0.17H + 0.35BH` and shrink `25%` so the hero search bar and top telemetry stay unobstructed.
  - **Parallax & Bob:** `x += (mx - 0.5) * -38 * depth`, `y += (my - 0.5) * -26 * depth` (`depth = 0.6 + seed * 0.8`), vertical bob `sin(t * 0.7 + i * 1.7) * 5px`, subtle `rz` sway, cursor tilt `rx = (my - 0.5) * -16`, `ry = (mx - 0.5) * 22`, and cursor repel inside `1.25 * BW` pushing up to `0.35 * BW`.
  - **Hover:** `z = 70`, `scale = 1.07`, `rz` straightens by `55%`, cover cracks open (`open = 0.06`), and a sharp `#0d1110` hairline-bordered cursor tooltip displays blog title + author.
- **Intro Burst:** Folios start collapsed behind the headline (`scale: 0.15`, `opacity: 0`) and release staggered (`0.25s + i * 0.07s`).
- **Grid Layout (`View Index` / `Orbit | Grid` switch):**
  - Headline lockup lifts cleanly upward and scales down (`0.56`), active folios form a centered grid (`6` columns desktop, `3` columns `<760px`, scale `min(0.78, 0.24H / BH)`, centered at `0.66H`) with subtle parallax.
  - Switching layouts kicks every folio's `rz` and `z` velocity for physical continuity; CTA toggles between `View Grid` and `Back to Orbit`.
- **Filtering & Search:**
  - Accent-insensitive search across `title`, `author`, `category`, and `domain`; `/` focuses search; arrow keys + `Enter` open the highlighted result; empty state `"No blogs match…"`.
  - Category chips filter and toggle cleanly; inactive folios drop below the viewport (`y = H + 1.2 * BH`), rotating and fading, while active folios re-space evenly around the ring.
- **Drag to Throw:**
  - `pointerdown` grabs the folio (`z: 110`, `scale: 1.1`), tilting dynamically with pointer velocity (`rz = tilt + vx * 2.2`, `ry = vx * 3`, `rx = -vy * 3`).
  - Release imparts `pointerVelocity * 60` so it flies and springs back to its orbit slot, showing a sharp bottom status toast (`"Nice throw."` / `"It always comes back."` / `"Gravity: optional."`).
  - Movement `< 6px` opens Focus View.

---

## 5. Focus View & Reading List (Blog-Native)
When a 3D blog folio is clicked (Focus View):
- Hero copy fades out; `body` scroll locks only while Focus View is open.
- **Selected folio:** moves to `x = max(BW * s * 1.5 + 30, 0.53W - BW * s / 2 - 24)`, `y = 0.5H`, `scale = min(1.6, 0.56H / BH)`, `z = 120`, `rz = 0`, `ry = -12` + slight parallax; after `650ms`, cover swings open to `--open = 0.92`, revealing the endpaper and `page1` excerpt.
- **Other folios:** fly outward along their radial angle (`× 0.62W / 0.62H`) and fade out.
- **Detail Panel (`left: 57%`, `#0d1110` hairline framing):**
  - Category & year (`Manrope 500` uppercase `.2em`, mist).
  - Title (`Unbounded 600`, `clamp(30px, 3.6vw, 54px)`).
  - `"by {author} · {domain}"`.
  - Hairline-separated telemetry row: `READ TIME`, `ENDORSEMENTS` (`#e44b3c` numeral), `COMMENTS` (`seed` + live count).
  - Editorial note / reader commentary excerpt.
  - Actions (all `0px` radius):
    - `"Toggle Preview"` (swings cover open/closed between `0.92` and `0.08`)
    - `"Save to Reading List"` (triggers flying `w=300` thumbnail arc animation over `900ms` into the Reading List counter, bumping the counter and switching state to `"Saved ✓"` in `#e44b3c` / `#e9ede6` hairline)
    - `"Read Original ↗"` (opens the blog's real `url` in a new tab with `rel="noopener noreferrer"`) and, if matching a live `/api/blogs` entry while signed in, `"Open in Index"` linking directly to `/blogs/:id`.
- **Controls:** Sharp `0px` close button (`×`) at top-left, `←` / `→` buttons at bottom-center, keyboard `ArrowLeft`/`ArrowRight`/`Escape`, and click-backdrop-to-close.
- **Reading List Drawer (`Reading List (N)`):** Clicking the top-right Reading List button opens a hairline dropdown of saved blog thumbnails; clicking any item opens it in Focus View.

---

## 6. Hero Copy & Controls (Geometric Dark)
Inside the `100svh` Orbit Hero stage (below `TopBar`):
- **Top telemetry / controls bar inside stage:**
  - Left: live counter `"{entries} blogs · {contributors} contributors"` (`Manrope 500`, uppercase `.2em`, `--mist`).
  - Center: `340px` sharp hairline search bar (`rgba(13, 17, 16, .86)` + `backdrop-filter: blur(10px)`, `1px solid var(--rule)`, placeholder `"Search engineering blogs"`, `/` keycap hint, and live results dropdown highlighting matched text in `#e44b3c`).
  - Right: sharp `"Reading List"` hairline button with live saved count badge.
- **Center Lockup:**
  - Headline (`Unbounded 600`, `clamp(36px, 5vw, 84px)`, `letter-spacing: -0.05em`, `line-height: 1.02`):
    `"One Index for / Every [mini folio] Curious Mind."`
  - **Inline Mini 3D Folio:** `0.62em × 0.84em`, rotated `-9deg`, between `"Every"` and `"Curious"`. Flips on `rotateY` every `2.6s` through the 12 blog covers, scales `1.12` on hover, and clicking it shuffles the orbit ring (randomizing tilts + kicking velocities + toast `"Index shuffled"`).
  - Subline (`Manrope 300`, `--mist`): `"A curated archive of engineering essays, systems notes, and craft monographs."`
  - Primary CTA (`0px` radius, `#e44b3c` ember or high-contrast `#e9ede6` fill): `"View Grid"` with `→` arrow rotating `-45deg` on hover.
  - 4 Category Chips (`Architecture 3`, `Systems 3`, `Craft 3`, `Testing 3` or matching your 4 exact categories) in sharp `1px solid var(--rule)` boxes; active chip flips to `#e44b3c` / `#e9ede6` high-contrast state.
- **Corners:** Bottom-left hint `"Drag to throw · Drag space to spin · Click to open"` (`--mist`), bottom-right segmented `Orbit | Grid` switch (`0px` radius), and bottom-center sharp toast bar.
- **Responsive (`<760px`):** Hide top-left counter and bottom-left hints; scale headline cleanly (`~9.5vw` without overflow); `BW = min(30vw, 140px)`, orbit radii `0.5W × 0.42H`; Focus View places folio at top center (`0.34H`) and detail panel below (concise metadata); Grid uses `3` columns; Orbit/Grid toggle centers at bottom.

---

## 7. Verification
1. Verify every researched blog image URL/asset loads cleanly (`naturalWidth > 0`, no 404s or broken image icons; fallback renders cleanly if offline).
2. Verify `npm run build:ui` and `npm test` pass with zero errors.
3. Verify in a real browser (desktop & `<760px` mobile):
   - Vertical scrolling still reaches the lower `Landing.jsx` bands (`Wipe`, `TracePlot`, `PolarForms`, `Ruled Catalog`, `FAQ`) smoothly with zero global `overflow: hidden` lock.
   - `document.documentElement.scrollWidth <= window.innerWidth` on all viewports.
   - Orbit, drag-to-throw, mini-folio shuffle, category filters, `/` search, Orbit ↔ Grid morph, Focus View cover open, and Reading List flying animation all work smoothly at 60fps in the Geometric Dark palette.

# BlogList UI Revamp Specification & Prompt

You are revamping the frontend of `bloglist-app` on branch `revamp/geometric-dark-ui`.

## 1. Repository State & Architecture Setup
Inspect the repo before editing:
- The Express/Mongoose backend (`app.js`, `index.js`, `controllers/`, `models/`, `utils/`, `tests/`) is already in place and serves static files from `dist/`.
- Currently there is NO frontend source directory in this repository—only a legacy compiled bundle in `dist/` (Bootstrap 4, FontAwesome, Poppins/Inter, rounded cards, `#ff6f00`/`#ffa726` gradients, CSS box-shadow glows, and a background PNG).
- Scaffold a clean React + Vite frontend inside `client/` (preserving all backend API contracts), update root `package.json` scripts (`build:ui` / `dev`) so `client/` builds directly into `dist/`, and add an Express SPA fallback in `app.js` for non-`/api/*` GET requests before `middleware.unknownEndpoint` so client routes (`/blogs/:id`, `/users`, `/users/:id`, `/login`) work on hard refresh.
- Do not break any existing backend tests (`npm test`).

Preserve 100% of the existing backend API functionality:
- `POST /api/login` (`{ username, password }` -> `{ token, username, name }`)
- `POST /api/users` (`{ username, password, name }`, minLength 3 on username and password)
- `GET /api/users` (populated with `blogs: [{ title, author, url, id }]`)
- `GET /api/blogs` (populated with `user: { username, name, id }`, `title`, `author`, `url`, `likes`, `comments`, `id`)
- `POST /api/blogs` (Bearer token via `Authorization` header; `{ title, author, url, likes }`)
- `PUT /api/blogs/:id` (`{ likes }` -> returns populated blog)
- `POST /api/blogs/:id/comments` (`{ comment }` -> appends to `comments`)
- `DELETE /api/blogs/:id` (Bearer token; creator-only authorization)

### Data & MongoDB Seeding / Dummy Content
- A `.env` file is at the repo root (`PORT`, `MONGODB_URI`, `TEST_MONGODB_URI`, `SECRET`). Check whether `MONGODB_URI` is populated and inspect the existing documents currently in MongoDB (`blogs` and `users` collections, as well as the schema/examples in `tests/test_helper.js` such as `"React patterns"` by Michael Chan, `"Go To Statement Considered Harmful"` by Edsger W. Dijkstra, `"Canonical string reduction"`, etc.).
- Add an idempotent seed script (e.g. `npm run seed` or `utils/seed.js`) and rich realistic dummy/preview entries with real, relevant technical-engineering/craft article links, authors, realistic like counts, and sample comments modeled closely on the existing data already present in the MongoDB connection.
- Never wipe or overwrite existing MongoDB records automatically on server start; only insert seed/dummy records when running the explicit seed command (if collections are empty or `--force` is passed) or when rendering showcase/unauthenticated preview bands if the database has fewer than enough entries.

---

## 2. Design Language (Zero "2025 Gen-AI Slop")
Replace the current Bootstrap/gradient/glow UI completely with a **Geometric Dark** design language:

### Forbidden Patterns
- NO Bootstrap, NO FontAwesome, NO Poppins/Inter, NO `orange_bg2` background images.
- NO `border-radius` anywhere (`0px` everywhere).
- NO `box-shadow` or CSS glow boxes.
- NO multi-stop orange gradients (`#ff6f00` -> `#ffa726`), NO neon borders, NO bouncy spring sliders (`cubic-bezier(.68,-.55,.265,1.55)`), NO pulsing heart icons or generic SaaS cards.

### Color Tokens (Strict)
- Ground ink: `#070908`
- Alternate pinned stage / surface grounds: `#0d1110` and `#101412`
- Primary bone text: `#e9ede6` (secondary bone tone: `#dfe4dd`)
- Secondary mist copy: `#a9b5b2`
- Single chroma accent (ember — used strictly as heat/signal, never branding): `#e44b3c`
- Hairline borders/rules: `rgba(233, 237, 230, .16)` and `rgba(233, 237, 230, .08)`

Ration `#e44b3c` strictly to:
1. Half of the hero/brand wordmark
2. Process / telemetry figures, temperatures, like counts, and index numerals
3. The active curve trace and progress/hairline fills
4. Prices/counts/figures in ruled tables
5. At most one primary submit/CTA button per view

### Typography
Load `Unbounded:wght@600` and `Manrope:wght@300;500`:
- **Display / Headlines / Wordmarks / Numerals:** `Unbounded` `600`, `letter-spacing: -0.05em` on headlines and `-0.075em` on the hero poster wordmark.
- **Body:** `Manrope` `300` at `15px / 1.6`.
- **Furniture (nav links, labels, straplines, table headers, buttons, metadata):** `Manrope` `500`, `clamp(.8rem, 1vw, 1rem)`, `letter-spacing: 0.2em`, `text-transform: uppercase`.

### Motion & Generated Light
- **Easing:** `cubic-bezier(.16, 1, .3, 1)` for reveals and motion; `cubic-bezier(.65, 0, .35, 1)` for mechanical/technical state switches.
- **Generated light only:** Draw radial ember gradients on `<canvas>` composited with `mix-blend-mode: screen`.
- **Single scroll engine:** Drive all scroll-choreographed quantities via **ONE** `requestAnimationFrame`-throttled scroll listener writing CSS custom properties (`--p`, etc.) on the active pinned stages.
- **Per-atom reveal choreography:** Split headlines, statements, ledes, and explainer/column paragraphs into per-word `inline-block` spans rising `0.4em` on a `36ms` incremental delay. Tag every column, title, table row, table cell, process row segment, FAQ summary, hero strap, footer item, button, and nav link with `data-rev` and `--d` (`40ms`–`100ms * index`), revealed by **ONE** `IntersectionObserver` at `threshold: 0.12` (respecting `prefers-reduced-motion`).

---

## 3. Experience & View Architecture

### A. Scroll-Choreographed Landing / Entry Experience (when unauthenticated or via `/` showcase route)
Implement the four tall pinned stages (`position: sticky; top: 0; height: 100svh; overflow: hidden`) followed by normal ruled bands, themed authentically around the BlogList editorial reading/publishing index:

1. **Stage 1 (`300svh`) — Molten Glow Hero:**
   - Full-bleed `<canvas>` drawing 5 radial `#e44b3c` gradients (16%–28% alpha), each drifting on its own sine of time, composited with `mix-blend-mode: screen`.
   - Canvas opacity rises from `0.55` to `1.0` across `--p`.
   - Lockup lifts `52px` and fades as `--p` advances; includes entry CTA to sign in / enter the index.
   - Wordmark split so the second half is `#e44b3c`. Size the wordmark from character count and Unbounded's `~0.68em` advance:
     `font-size: min(clamp(3rem, 37vw, 22rem), calc(90vw / (chars * .68)))`
     Verify `el.scrollWidth <= el.clientWidth` so it never clips inside `overflow: hidden`.

2. **Stage 2 (`280svh`) — Left-to-Right Wipe (`#0d1110`):**
   - Statement at `clamp(1.9rem, 6.4vw, 5.4rem)` over `15ch` in `16%` bone.
   - Overlay an exact absolutely-positioned clone in full `#e9ede6` bone, revealed by `clip-path: inset(0 calc(100% - var(--wipe) * 100%) 0 0)` where `wipe = clamp(0, p * 1.2, 1)`.
   - Underneath, a hairline rule (`rgba(233,237,230,.16)`) with an `#e44b3c` fill bar tracking the exact same `--wipe` width.
   - Ensure the clone's bounding rect matches the base element to `0px` on `x`, `y`, and `width`.

3. **Stage 3 (`380svh`) — Scroll-Traced Data Curve (`#101412`):**
   - Two-column layout.
   - Left: headline with an ember clause + 5 ruled process/archive rows (numeric figure in `Unbounded 600` `#e44b3c`, bold label, muted `mist` note) starting at `0.28` opacity and lighting cumulatively as `Math.floor(p * 5)` advances.
   - Right: hairline-bordered `<canvas>` plot. Define an array of real numeric values (derived from live blog engagement/archive cadence or a deterministic series) and interpolate piecewise linearly between points. Draw the full curve once in `22%` bone, draw it again in `2.4px` `#e44b3c` strictly from `0` to `p`, render a pulsing dot + soft halo at the trace head, and display a large `Unbounded 600` corner readout computed from the exact interpolated value at `p`—so the number, trace head, and highlighted row are the same fact rendered three ways.

4. **Stage 4 (`300svh`) — Scaling Molten Polar Form (`#070908`):**
   - Content bottom-aligned.
   - `<canvas>` drawing 3 nested closed forms by walking a polar loop (`0..2π`), modulating radius with two summed sines of angle and time, filled with a radial `#e44b3c` gradient (`16%` -> `0%`) and stroked at `34%`, scaled from `0.72` to `1.22` across `--p` with `mix-blend-mode: screen`.
   - Closing headline + entry trigger into the app/auth.

5. **Normal Ruled Bands:**
   - 3-column explainer (hairline rules, per-word stagger).
   - Ruled catalog/preview table (collapsing cleanly from 3 columns to 2 columns below `700px`) with `#e44b3c` figures.
   - Native `<details>`/`<summary>` FAQ band with a CSS-only `+` / `×` indicator.

### B. Authenticated BlogList App Views (Same Geometric Dark System)
Rebuild every interactive view in the exact same `#070908` / `#0d1110` / `#e9ede6` / `#a9b5b2` / `#e44b3c` architectural style:
- **Persistent Top Bar:** `1px solid rgba(233,237,230,.16)` bottom hairline, brand wordmark (half bone, half ember), `Manrope 500` uppercase `.2em` links (`INDEX`, `CONTRIBUTORS`, `LANDING`), current user handle, and hairline `LOG OUT` action.
- **Auth View (`/login` or inline access panel):** Clean mechanical mode toggle (`SIGN IN` / `REGISTER`, `cubic-bezier(.65,0,.35,1)`), `0px` radius bottom-ruled or hairline-framed inputs focusing to `#e44b3c`, subtle screen-blended ember canvas accent, one `#e44b3c` submit button.
- **Blogs Index (`/blogs`):**
  - Summary header with total entries / total endorsements in `Unbounded 600` (`#e44b3c` numerals) and a collapsible `+ SUBMIT ENTRY` drawer/form (`title`, `author`, `url`).
  - Ruled table/index sorted by likes descending (`1px solid rgba(233,237,230,.08)` rows, `16%` header rule): index number, `Unbounded` blog title link to `/blogs/:id`, author in `#a9b5b2`, submitter, and `#e44b3c` like count + quick endorse trigger. Collapses cleanly below `700px`.
- **Blog Detail (`/blogs/:id`):**
  - Full-width `Unbounded 600` title, hairline-separated metadata bar (`AUTHOR`, `SOURCE URL`, `LOGGED BY`), large `#e44b3c` `Unbounded` likes readout with mechanical `ENDORSE` action, creator-only `REMOVE` action (clean inline confirmation), and ruled **Commentary** ledger (`POST /api/blogs/:id/comments`) with `0px` hairline input and ruled comment rows.
- **Contributors (`/users`) & Contributor Detail (`/users/:id`):**
  - Ruled directory listing user name, `@username`, and `#e44b3c` entry count in `Unbounded 600`.
  - User detail showing contributor header and their ruled list of submitted blogs linking to `/blogs/:id`.
- **Notifications:** Fixed status bar (`0px` radius, `#0d1110` surface, `#e44b3c` rule for errors, `#e9ede6` rule for confirmations).

---

## 4. Verification Checklist
Before finishing:
1. Build `client/` cleanly into `dist/` (`npm run build:ui`) with zero warnings/errors.
2. Run backend tests (`npm test`) and verify they pass.
3. Start the app locally and verify in a real headless/desktop + `<700px` mobile viewport:
   - Zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
   - Hero wordmark `scrollWidth <= clientWidth` (no hidden clipping).
   - Stage 2 wipe clone rect matches base rect to `0px` on `x`, `y`, and `width`.
   - Stage 3 curve readout, trace head, and highlighted row stay mathematically synchronized across scroll positions.
   - All auth, create blog, like, comment, delete, and user navigation flows work end-to-end against `/api/*`.

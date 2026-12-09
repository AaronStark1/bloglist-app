<a href="https://bloglist-app-op8x.onrender.com"><img src="docs/readme/banner.jpg" alt="BlogList: an index of engineering writing. Log the essays worth reading. Endorse the ones that earned it." width="100%"></a>

<p>
  <a href="https://bloglist-app-op8x.onrender.com"><img alt="Open the live index on Render" src="https://img.shields.io/badge/Open_the_live_index-e44b3c?style=for-the-badge&logo=render&logoColor=white"></a>
  <a href="docs/reel/bloglist-showreel-web.mp4"><img alt="Watch the 40-second showreel" src="https://img.shields.io/badge/Watch_the_showreel-101412?style=for-the-badge"></a>
</p>

**BlogList** is a MERN app for keeping a shared index of engineering writing. Sign in, log an essay by its title, author and link, endorse the ones that earned it, and add notes to each entry's commentary ledger.

Version 2 rebuilt the whole front end in a **Geometric Dark** design language, and the landing page now opens on a 3D orbit of twelve featured essays. Every API contract is unchanged. Section N°02 compares the two versions screen by screen.

**Live:** [bloglist-app-op8x.onrender.com](https://bloglist-app-op8x.onrender.com)

<img src="docs/readme/after/landing.png" alt="The BlogList landing page: the headline 'One Index for Every Curious Mind.' surrounded by 3D folios of engineering essays, with search, category filters, a reading list and an orbit/grid switch." width="100%">

<br>

## N°01 · Features

| No. | Feature | Where |
| :-- | :-- | :-- |
| 01 | Sign in or register. JWT sessions, bcrypt-hashed passwords | `/login` |
| 02 | Log an entry with its title, author and source URL | `/blogs` → Submit entry |
| 03 | An index ranked by endorsements, with a quick endorse on every row | `/blogs` |
| 04 | An entry page: endorse it, remove it if it is yours, and add to the commentary ledger | `/blogs/:id` |
| 05 | A contributors directory, plus a page for each contributor listing their entries | `/users`, `/users/:id` |
| 06 | A 3D blog orbit: drag to throw, orbit/grid switch, `/` to search, category filters, focus view and a reading list | `/` |
| 07 | Responsive down to phone width, and calm under `prefers-reduced-motion` | Everywhere |

<br>

## N°02 · Before and after

Version 1 used Bootstrap 4, FontAwesome, Poppins, rounded cards, orange gradients and glows over a background image. Version 2 keeps every API contract and redraws every screen. Each pair below shows the same task in both versions.

<table>
  <tr>
    <th width="50%" align="left">BEFORE · V1</th>
    <th width="50%" align="left">AFTER · V2 GEOMETRIC DARK</th>
  </tr>
  <tr>
    <td colspan="2"><b>01 · Detailed blog view</b></td>
  </tr>
  <tr>
    <td valign="top"><img src="https://github.com/user-attachments/assets/53eb980e-6c50-4b0f-a842-4141039f12f4" alt="v1 detailed blog view: an orange title in a rounded card, a Like button, a red remove button and a bulleted comment list over an orange wave background." width="100%"></td>
    <td valign="top"><img src="docs/readme/after/entry-detail.png" alt="v2 entry page: a large Unbounded title, a ruled metadata bar for author, source URL and logged by, a large ember endorsement count with Endorse and Remove, and a numbered commentary ledger." width="100%"></td>
  </tr>
  <tr>
    <td colspan="2"><b>02 · Blog creation form</b></td>
  </tr>
  <tr>
    <td valign="top"><img src="https://github.com/user-attachments/assets/08626cdf-814f-44a1-8e83-55622e7a6e3a" alt="v1 blog creation form: a rounded card with Title, Author and URL fields, a gradient Create Blog button and a red cancel button." width="100%"></td>
    <td valign="top"><img src="docs/readme/after/submit-entry.png" alt="v2 submit-entry drawer: Title, Author and Source URL fields in one ruled row above the index, with a single ember Log entry button." width="100%"></td>
  </tr>
  <tr>
    <td colspan="2"><b>03 · New blog added</b></td>
  </tr>
  <tr>
    <td valign="top"><img src="https://github.com/user-attachments/assets/f8359eeb-5473-4250-809f-d46be04795a0" alt="v1 after adding a blog: a green rounded toast in the corner above a column of rounded blog cards." width="100%"></td>
    <td valign="top"><img src="docs/readme/after/entry-logged.png" alt="v2 after logging an entry: a square status bar reading 'Logged TDD harms architecture' over the reading index, a ruled table ranked by endorsements with ember figures." width="100%"></td>
  </tr>
  <tr>
    <td colspan="2"><b>04 · User details view</b></td>
  </tr>
  <tr>
    <td valign="top"><img src="https://github.com/user-attachments/assets/b3b96f0e-5eeb-4a9e-847e-7e5710699b1c" alt="v1 user details: the user's name and an Added Blogs table with a highlighted orange row." width="100%"></td>
    <td valign="top"><img src="docs/readme/after/contributor.png" alt="v2 contributor page: the contributor's name in Unbounded, ember counts for entries and endorsements received, and a numbered ruled list of their entries." width="100%"></td>
  </tr>
</table>

### New in v2

<table>
  <tr>
    <th width="50%" align="left">SIGN IN</th>
    <th width="50%" align="left">CONTRIBUTORS</th>
  </tr>
  <tr>
    <td valign="top"><img src="docs/readme/after/sign-in.png" alt="v2 sign-in view: an ember glow behind the headline 'Return to the index.', a Sign in / Register toggle, hairline inputs and one ember Sign in button." width="100%"></td>
    <td valign="top"><img src="docs/readme/after/contributors.png" alt="v2 contributors directory: a ruled list of contributors with their handles and ember entry counts." width="100%"></td>
  </tr>
</table>

<p align="center">
  <img src="docs/readme/after/phone-index.png" alt="The reading index at phone width: the table collapses to number, title, author and endorsements." width="280">
  &nbsp;&nbsp;
  <img src="docs/readme/after/phone-entry.png" alt="An entry page at phone width: the metadata bar stacks into ruled rows above the endorsement count." width="280">
</p>

<br>

## N°03 · Showreel

<a href="docs/reel/bloglist-showreel-web.mp4"><img src="docs/reel/bloglist-showreel-poster.jpg" alt="Showreel poster: twelve BlogList folios in two ruled rows, half with ember covers and half with bone covers, each showing an essay title and its endorsement count." width="100%"></a>

A 40-second motion piece built from the app's own covers and fonts. `showreel/reel.html` is rendered frame by frame with Playwright, then encoded with ffmpeg. Click the poster for the web cut ([`docs/reel/bloglist-showreel-web.mp4`](docs/reel/bloglist-showreel-web.mp4)). The master is [`docs/reel/bloglist-showreel.mp4`](docs/reel/bloglist-showreel.mp4).

<br>

## N°04 · Design language

The client lives in `client/` and builds into `dist/`, which Express serves. It uses plain CSS (no UI framework) in a "Geometric Dark" design language: Unbounded and Manrope, self-hosted; square corners; no CSS shadows or gradients; light is drawn on `<canvas>`. One accent, ember `#e44b3c`, is reserved for figures, progress and the single primary action per view.

| Token | Value | Used for |
| :-- | :-- | :-- |
| `--ink` | ![#070908](https://img.shields.io/badge/%23070908-070908?style=for-the-badge) | Ground |
| `--ground-2`, `--ground-3` | ![#0d1110](https://img.shields.io/badge/%230d1110-0d1110?style=for-the-badge) ![#101412](https://img.shields.io/badge/%23101412-101412?style=for-the-badge) | Alternate grounds for pinned stages and surfaces |
| `--bone` | ![#e9ede6](https://img.shields.io/badge/%23e9ede6-e9ede6?style=for-the-badge) | Primary text |
| `--mist` | ![#a9b5b2](https://img.shields.io/badge/%23a9b5b2-a9b5b2?style=for-the-badge) | Secondary copy |
| `--ember` | ![#e44b3c](https://img.shields.io/badge/%23e44b3c-e44b3c?style=for-the-badge) | Figures, progress, one primary action per view |
| `--rule` | `rgba(233, 237, 230, .16)` | Hairlines |

| Face | Setting | Used for |
| :-- | :-- | :-- |
| Unbounded 600 | Tracking `-0.05em` (headlines), `-0.075em` (poster) | Headlines, wordmark, numerals |
| Manrope 300 | `15px / 1.6` | Body copy |
| Manrope 500 | Uppercase, tracking `0.2em` | Furniture: navigation, labels, buttons, metadata |

There are two easing curves. `cubic-bezier(.16, 1, .3, 1)` drives reveals and motion, and `cubic-bezier(.65, 0, .35, 1)` drives mechanical state switches.

The landing page opens with an interactive 3D blog orbit (`client/src/orbit/`). Twelve featured essays from the seed catalog are rendered as pure-CSS 3D folios and moved by spring physics on the page's single animation loop. It supports drag-to-throw, an orbit/grid switch, `/` search, category filters, a focus view and a reading list. Cover art is in `client/public/blog-covers/`; [`CREDITS.md`](client/public/blog-covers/CREDITS.md) there lists the source of every image taken from an essay.

<br>

## N°05 · Stack

**Frontend**

[![React](https://img.shields.io/badge/-React-101412?logo=react&logoColor=e9ede6&style=for-the-badge)](https://react.dev/)
[![React Router](https://img.shields.io/badge/-React_Router-101412?logo=reactrouter&logoColor=e9ede6&style=for-the-badge)](https://reactrouter.com/)
[![Vite](https://img.shields.io/badge/-Vite-101412?logo=vite&logoColor=e9ede6&style=for-the-badge)](https://vitejs.dev/)
[![Fontsource](https://img.shields.io/badge/-Fontsource-101412?style=for-the-badge)](https://fontsource.org/)

**Backend**

[![Node.js](https://img.shields.io/badge/-Node.js-101412?logo=node.js&logoColor=e9ede6&style=for-the-badge)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/-Express.js-101412?logo=express&logoColor=e9ede6&style=for-the-badge)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/-MongoDB-101412?logo=mongodb&logoColor=e9ede6&style=for-the-badge)](https://mongodb.com/)
[![Mongoose](https://img.shields.io/badge/-Mongoose-101412?logo=mongoose&logoColor=e9ede6&style=for-the-badge)](https://mongoosejs.com/)
[![JWT](https://img.shields.io/badge/-JWT-101412?logo=jsonwebtokens&logoColor=e9ede6&style=for-the-badge)](https://jwt.io/)

**Tooling**

[![Node test runner](https://img.shields.io/badge/-node:test-101412?logo=node.js&logoColor=e9ede6&style=for-the-badge)](https://nodejs.org/api/test.html)
[![Supertest](https://img.shields.io/badge/-Supertest-101412?style=for-the-badge)](https://github.com/ladjs/supertest)
[![MongoDB Memory Server](https://img.shields.io/badge/-mongodb--memory--server-101412?logo=mongodb&logoColor=e9ede6&style=for-the-badge)](https://github.com/typegoose/mongodb-memory-server)
[![Dotenv](https://img.shields.io/badge/-Dotenv-101412?logo=dotenv&logoColor=e9ede6&style=for-the-badge)](https://www.npmjs.com/package/dotenv)
[![Playwright](https://img.shields.io/badge/-Playwright-101412?style=for-the-badge)](https://playwright.dev/)
[![FFmpeg](https://img.shields.io/badge/-FFmpeg-101412?logo=ffmpeg&logoColor=e9ede6&style=for-the-badge)](https://ffmpeg.org/)
[![Git](https://img.shields.io/badge/-Git-101412?logo=git&logoColor=e9ede6&style=for-the-badge)](https://git-scm.com/)

<br>

## N°06 · Run locally

**Prerequisites:** [Node.js](https://nodejs.org/) and a [MongoDB](https://www.mongodb.com/) database. The tests don't need one: they start an in-memory MongoDB.

### Environment variables

Add these to a `.env` file in the project root.

| Variable | Required | Value |
| :-- | :-- | :-- |
| `MONGODB_URI` | Yes | Your MongoDB connection string |
| `SECRET` | Yes | Your JWT secret |
| `PORT` | No | The API port. Defaults to `3001` |
| `TEST_MONGODB_URI` | No | A separate database for `npm test`. If it is unset, the tests start an in-memory MongoDB. They refuse to run against the database in `MONGODB_URI`, because they delete every blog and user |
| `SEED_PASSWORD` | No | The password `npm run seed` gives the contributors it creates. A random one is printed otherwise |

### Commands

Clone the project and install its dependencies.

```bash
git clone https://github.com/AaronStark1/bloglist-app.git
cd bloglist-app
npm install
```

Start the API (port 3001) and the Vite dev server (port 5173, proxying `/api`) together.

```bash
npm run dev
```

Build the client into `dist/`, then serve it with the API on port 3001.

```bash
npm run build:ui
npm start
```

Seed the index with the starter catalog of engineering essays (`utils/seed-data.json`). This inserts only into a database without blogs; `--force` adds whichever catalog entries are missing next to existing ones; `--dry-run` writes nothing. Existing records are never deleted or changed.

```bash
npm run seed
npm run seed -- --force
npm run seed -- --dry-run --force
```

Run the backend tests.

```bash
npm test
```

Render the showreel into `docs/reel/`. It needs the client's dependencies installed first, for the fonts.

```bash
npm --prefix client install
npm --prefix showreel install
npm --prefix showreel run render
```

<br>

## N°07 · Project layout

```
client/          React + Vite front end; builds into dist/
  src/orbit/       the 3D blog orbit on the landing page
  src/views/       Landing, Auth, BlogsIndex, BlogDetail, Users, UserDetail
  src/styles/      tokens.css and the Geometric Dark stylesheets
  public/blog-covers/   cover art and CREDITS.md
controllers/     Express routers for /api/blogs, /api/users, /api/login
models/          Mongoose models for blogs and users
utils/           config, middleware, the seed script and its catalog
tests/           node:test + Supertest API tests
showreel/        the 40-second reel and its render pipeline
docs/            the rendered reel and the README images
```

The briefs behind version 2 are in [`REVAMP_PROMPT.md`](REVAMP_PROMPT.md), [`ORBIT_ANIMATION_PROMPT.md`](ORBIT_ANIMATION_PROMPT.md) and [`SHOWREEL_PROMPT.md`](SHOWREEL_PROMPT.md).

<br>

---

<sub>BLOGLIST · AN INDEX OF ENGINEERING WRITING · SET IN UNBOUNDED AND MANROPE</sub>

import catalog from '@seed'
import { normalizeTitle } from '../lib/format'

// Twelve featured essays from the seed catalog, four categories of three.
// Title, author, url, likes and reader comments come from utils/seed-data.json;
// everything else was researched from the essays themselves (dates, word counts
// at ~230 words a minute, and the cover art listed in blog-covers/CREDITS.md).
// Ordered so that neighbours on the ring belong to different categories.
const FEATURED = [
  {
    title: 'Choose Boring Technology',
    category: 'Systems',
    short: 'Choose Boring Technology',
    domain: 'mcfunley.com',
    year: 2015,
    readMinutes: 8,
    image: '/blog-covers/choose-boring-technology.jpg',
    ratio: 16 / 9,
    cover: ['#24282a', '#151918', '#e44b3c'],
    summary:
      'Every team gets a few innovation tokens. Spend them on what makes the product different and run the rest on technology whose failure modes are already known.',
  },
  {
    title: "Parse, don't validate",
    category: 'Languages',
    short: "Parse, don't validate",
    domain: 'lexi-lambda.github.io',
    year: 2019,
    readMinutes: 19,
    image: '/blog-covers/parse-dont-validate.svg',
    ratio: 4 / 3,
    cover: ['#2c2f22', '#191b13', '#dfe4dd'],
    summary:
      'Instead of checking input and throwing that knowledge away, parse it into a type that cannot represent the invalid cases, so the rest of the program can rely on what the boundary proved.',
  },
  {
    title: 'The Wrong Abstraction',
    category: 'Design',
    short: 'The Wrong Abstraction',
    domain: 'sandimetz.com',
    year: 2016,
    readMinutes: 5,
    image: '/blog-covers/the-wrong-abstraction.svg',
    ratio: 4 / 3,
    cover: ['#383d39', '#202421', '#e44b3c'],
    summary:
      'Duplication is far cheaper than the wrong abstraction. When a shared abstraction starts collecting parameters and conditionals, inline it back into its callers and start again.',
  },
  {
    title: 'A Complete Guide to useEffect',
    category: 'Craft',
    short: 'A Complete Guide to useEffect',
    domain: 'overreacted.io',
    year: 2019,
    readMinutes: 51,
    image: '/blog-covers/a-complete-guide-to-useeffect.png',
    ratio: 318 / 252,
    cover: ['#2b3134', '#171c1e', '#dfe4dd'],
    summary:
      'Effects are not lifecycle methods. Each render has its own props, state and effects, and the dependency list tells React when an effect has fallen out of sync with them.',
  },
  {
    title: 'How Complex Systems Fail',
    category: 'Systems',
    short: 'How Complex Systems Fail',
    domain: 'how.complexsystems.fail',
    year: 1998,
    readMinutes: 9,
    image: '/blog-covers/how-complex-systems-fail.svg',
    ratio: 4 / 3,
    cover: ['#dfe4dd', '#2b3134', '#e44b3c'],
    summary:
      'Eighteen short observations on why complex systems always run in degraded mode, why catastrophe needs several failures at once, and how hindsight bias distorts every review.',
  },
  {
    title: 'What Color is Your Function?',
    category: 'Languages',
    short: 'What Color is Your Function?',
    domain: 'journal.stuffwithstuff.com',
    year: 2015,
    readMinutes: 15,
    image: '/blog-covers/what-color-is-your-function.svg',
    ratio: 4 / 3,
    cover: ['#121614', '#0b0e0d', '#e44b3c'],
    summary:
      'A fable about red and blue functions that explains the real cost of async: once one function is asynchronous, every function that calls it has to become asynchronous too.',
  },
  {
    title: "Mocks Aren't Stubs",
    category: 'Design',
    short: "Mocks Aren't Stubs",
    domain: 'martinfowler.com',
    year: 2007,
    readMinutes: 27,
    image: '/blog-covers/mocks-arent-stubs.svg',
    ratio: 4 / 3,
    cover: ['#1e2722', '#121814', '#dfe4dd'],
    summary:
      'Fowler sorts out the test doubles, contrasts state verification with behaviour verification, and shows how classicist and mockist TDD lead to different designs.',
  },
  {
    title: 'Practical Typography',
    category: 'Craft',
    short: 'Practical Typography',
    domain: 'practicaltypography.com',
    year: 2010,
    readMinutes: 3,
    image: '/blog-covers/practical-typography.jpg',
    ratio: 800 / 417,
    cover: ['#0f1312', '#080a09', '#dfe4dd'],
    summary:
      'A free web book on the typography of everyday documents: body text, line length, spacing and fonts, and the small rules that make text easier to read.',
  },
  {
    title: 'Notes on Distributed Systems for Young Bloods',
    category: 'Systems',
    short: 'Distributed Systems for Young Bloods',
    domain: 'somethingsimilar.com',
    year: 2013,
    readMinutes: 17,
    image: '/blog-covers/notes-on-distributed-systems.svg',
    ratio: 4 / 3,
    cover: ['#1b2226', '#101518', '#e44b3c'],
    summary:
      'Distributed systems fail often and partially. Field notes on coordination, backpressure, partial availability, percentiles over averages and the other lessons usually learned in production.',
  },
  {
    title: 'Canonical string reduction',
    category: 'Languages',
    short: 'Canonical string reduction',
    domain: 'cs.utexas.edu/~EWD',
    year: 1981,
    readMinutes: 10,
    image: '/blog-covers/canonical-string-reduction.jpg',
    ratio: 3 / 2,
    cover: ['#cfd5cc', '#2a2e2b', '#e44b3c'],
    summary:
      'EWD808. Dijkstra describes the intermediate states of evaluating a SASL expression as SASL expressions themselves, looking for a strict scheme of scopes that sheds light on garbage detection.',
  },
  {
    title: 'First class tests',
    category: 'Design',
    short: 'First Class Tests',
    domain: 'blog.cleancoder.com',
    year: 2017,
    readMinutes: 5,
    image: '/blog-covers/first-class-tests.svg',
    ratio: 4 / 3,
    cover: ['#b9c1bc', '#262b28', '#e44b3c'],
    summary:
      'Martin defines unit, acceptance, integration and system tests, then argues that tests rot when they are coupled to internals. Treat them as first-class citizens of the system.',
  },
  {
    title: 'Learnable Programming',
    category: 'Craft',
    short: 'Learnable Programming',
    domain: 'worrydream.com',
    year: 2012,
    readMinutes: 43,
    image: '/blog-covers/learnable-programming.png',
    ratio: 201 / 182,
    cover: ['#2e2925', '#1a1714', '#dfe4dd'],
    summary:
      'Programming environments should show the data and the behaviour of a program as it is written, instead of asking people to simulate the computer in their heads.',
  },
]

export const CATEGORIES = ['Systems', 'Languages', 'Design', 'Craft']

const TILTS = [-16, 12, -8, 15, -13, 9, -18, 11, -6, 17, -12, 7]

const slug = (title) =>
  normalizeTitle(title)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const LIGHT_COVERS = new Set(['#dfe4dd', '#cfd5cc', '#b9c1bc'])

const seedByTitle = new Map(catalog.entries.map((entry) => [normalizeTitle(entry.title), entry]))

export const FOLIOS = FEATURED.map((featured, i) => {
  const seed = seedByTitle.get(normalizeTitle(featured.title))
  if (!seed) throw new Error(`Featured essay missing from seed-data.json: ${featured.title}`)
  const [coverColor, spineColor, endpaperColor] = featured.cover
  const comment = seed.comments.find((text) => text.length > 24) ?? seed.comments[0] ?? null
  return {
    ...featured,
    id: slug(featured.title),
    index: i,
    issue: String(i + 1).padStart(2, '0'),
    title: seed.title,
    author: seed.author,
    url: seed.url,
    likes: seed.likes,
    comments: seed.comments.length,
    comment,
    note: featured.summary,
    coverColor,
    spineColor,
    endpaperColor,
    light: LIGHT_COVERS.has(coverColor),
    tilt: TILTS[i],
    seed: Math.sin(i * 91.7) * 0.5 + 0.5,
    live: null,
  }
})

const normalizeUrl = (url) =>
  String(url ?? '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '')

/** Overlay live /api/blogs figures (likes, comments, id) on the featured essays. */
export function withLiveData(folios, blogs) {
  if (!blogs?.length) return folios
  const byTitle = new Map(blogs.map((blog) => [normalizeTitle(blog.title), blog]))
  const byUrl = new Map(blogs.map((blog) => [normalizeUrl(blog.url), blog]))
  return folios.map((folio) => {
    const live = byTitle.get(normalizeTitle(folio.title)) ?? byUrl.get(normalizeUrl(folio.url))
    if (!live) return folio
    return {
      ...folio,
      likes: live.likes ?? folio.likes,
      comments: live.comments?.length ?? folio.comments,
      live: { id: live.id },
    }
  })
}

// Accent-insensitive search with match positions mapped back to the original text.
const fold = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function foldWithMap(text) {
  let folded = ''
  const map = []
  for (let i = 0; i < text.length; i += 1) {
    const piece = fold(text[i])
    for (let j = 0; j < piece.length; j += 1) map.push(i)
    folded += piece
  }
  return { folded, map }
}

/** Splits `text` into [{ text, match }] runs around the first match of `query`. */
export function highlight(text, query) {
  const needle = fold(query.trim())
  if (!needle) return [{ text, match: false }]
  const { folded, map } = foldWithMap(text)
  const at = folded.indexOf(needle)
  if (at < 0) return [{ text, match: false }]
  const start = map[at]
  const end = map[at + needle.length - 1] + 1
  return [
    { text: text.slice(0, start), match: false },
    { text: text.slice(start, end), match: true },
    { text: text.slice(end), match: false },
  ].filter((run) => run.text)
}

export function searchFolios(folios, query) {
  const needle = fold(query.trim())
  if (!needle) return []
  return folios.filter((folio) =>
    [folio.title, folio.author, folio.category, folio.domain].some((field) => fold(field).includes(needle))
  )
}

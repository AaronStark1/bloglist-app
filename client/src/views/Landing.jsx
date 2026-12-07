import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router'
import EmberField from '../components/EmberField'
import PolarForms from '../components/PolarForms'
import Split from '../components/Split'
import TracePlot from '../components/TracePlot'
import Wordmark from '../components/Wordmark'
import { useData } from '../lib/data'
import { ROMAN, byLikes, count, pad, safeHref } from '../lib/format'
import { refreshStage, round4 } from '../lib/frame'
import { useStage, useTitle } from '../lib/hooks'
import { rev } from '../lib/reveal'
import { VOLUMES, buildArchive, entryAt, valueAt, volumeAt } from '../lib/series'
import { useSession } from '../lib/session'
import { buildShowcase } from '../lib/showcase'

// The 3D blog orbit is its own chunk: app routes never download it.
const OrbitHero = lazy(() => import('../orbit/OrbitHero'))

const figure = (value) => (value == null ? '—' : value < 100 ? pad(value) : count(value))

function Hud({ index }) {
  return (
    <div className="hud f" aria-hidden="true">
      <span>{pad(index)} / 04</span>
      <span className="hud__track">
        <span className="hud__fill" />
      </span>
    </div>
  )
}

/* Stage 1: molten glow hero ------------------------------------------------ */

function HeroStage({ user, live }) {
  const stage = useRef(null)
  const pin = useRef(null)
  useStage(stage, pin)

  const stats = live && {
    entries: live.length,
    endorsements: live.reduce((sum, blog) => sum + (blog.likes ?? 0), 0),
    contributors: new Set(live.map((blog) => blog.user?.id).filter(Boolean)).size,
  }

  return (
    <section ref={stage} className="stage stage--hero" aria-labelledby="hero-title">
      <div ref={pin} className="stage__pin">
        <EmberField className="stage__light" />
        <Hud index={1} />
        <div className="hero">
          <div className="hero__lockup">
            <p className="hero__strap f" {...rev(0, 80)}>
              An editorial index of engineering writing
            </p>
            <Wordmark as="h2" id="hero-title" poster data-wordmark {...rev(1, 80)} />
            <div className="hero__row">
              <Split
                as="p"
                className="lede"
                delay={220}
                text="A ruled, community-kept index of the essays, papers and talks worth an engineer's time. Logged, endorsed and annotated by the people who read them."
              />
              <div className="hero__actions">
                {user ? (
                  <>
                    <Link className="btn btn--ember" to="/blogs" {...rev(3, 80)}>
                      Enter the index
                    </Link>
                    <Link className="btn" to="/users" {...rev(4, 80)}>
                      Contributors
                    </Link>
                  </>
                ) : (
                  <>
                    <Link className="btn btn--ember" to="/login" {...rev(3, 80)}>
                      Sign in
                    </Link>
                    <Link className="btn" to="/login?mode=register" {...rev(4, 80)}>
                      Register
                    </Link>
                  </>
                )}
              </div>
            </div>
            <dl className="telemetry">
              {[
                ['Entries', stats?.entries],
                ['Endorsements', stats?.endorsements],
                ['Contributors', stats?.contributors],
              ].map(([label, value], i) => (
                <div key={label} {...rev(i + 5, 80)}>
                  <dt className="f">{label}</dt>
                  <dd className="num">{figure(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}

/* Stage 2: left-to-right wipe ---------------------------------------------- */

const STATEMENT = 'Good engineering writing outlives the stack it was written for.'

function WipeStage() {
  const stage = useRef(null)
  const pin = useRef(null)
  useStage(stage, pin, {
    derive: (p) => ({ '--wipe': round4(Math.min(1, Math.max(0, p * 1.2))) }),
  })

  return (
    <section ref={stage} className="stage stage--wipe" aria-labelledby="wipe-title">
      <div ref={pin} className="stage__pin">
        <Hud index={2} />
        <div className="wipe">
          <p className="wipe__strap f" {...rev(0, 80)}>
            Thesis
          </p>
          <div className="wipe__statement" data-rev="words">
            <Split as="p" host={false} id="wipe-title" className="wipe__base" text={STATEMENT} />
            <Split as="p" host={false} className="wipe__clone" aria-hidden="true" text={STATEMENT} />
            <div className="wipe__rule" aria-hidden="true">
              <span className="wipe__fill" />
            </div>
          </div>
          <Split
            as="p"
            className="wipe__caption"
            delay={160}
            text="Essays, papers and talks are logged once, ranked by the people who read them and kept findable for the next engineer who needs them."
          />
        </div>
      </div>
    </section>
  )
}

/* Stage 3: scroll-traced data curve ---------------------------------------- */

function TraceStage({ showcase }) {
  const stage = useRef(null)
  const pin = useRef(null)
  const rows = useRef([])
  const readout = useRef(null)
  const value = useRef(null)
  const caption = useRef(null)

  const archive = useMemo(() => buildArchive(showcase), [showcase])
  const archiveRef = useRef(archive)
  useLayoutEffect(() => {
    archiveRef.current = archive
  })

  const live = showcase.filter((entry) => entry.source === 'live').length
  const preview = showcase.length - live

  // The readout, the lit rows and (in TracePlot) the trace head all read this p.
  const sync = (p) => {
    const { points, count: total } = archiveRef.current
    const active = volumeAt(p)
    rows.current.forEach((row, i) => {
      if (!row) return
      row.toggleAttribute('data-lit', i <= active)
      if (i === active) row.setAttribute('aria-current', 'step')
      else row.removeAttribute('aria-current')
      row.style.setProperty('--fill', String(i < active ? 1 : i === active ? round4(p * VOLUMES - active) : 0))
    })
    const exact = valueAt(points, p)
    value.current.firstChild.nodeValue = count(exact)
    readout.current.dataset.value = String(exact)
    readout.current.dataset.p = String(p)
    caption.current.firstChild.nodeValue = `Entry ${pad(entryAt(points, total, p))} of ${pad(total)}`
  }

  useStage(stage, pin, { onProgress: sync })
  useEffect(() => {
    refreshStage(stage.current)
  }, [archive])

  return (
    <section ref={stage} className="stage stage--trace" aria-labelledby="trace-title">
      <div ref={pin} className="stage__pin">
        <Hud index={3} />
        <div className="trace">
          <div className="trace__copy">
            <div className="trace__head">
              <p className="trace__strap f" {...rev(0, 80)}>
                Archive telemetry · {pad(live)} live{preview > 0 ? ` + ${pad(preview)} preview` : ''}
              </p>
              <Split
                as="h2"
                id="trace-title"
                className="trace__title"
                parts={['Every endorsement', { text: 'compounds.', className: 'ember' }]}
              />
            </div>
            <ol className="trace__rows" data-trace-rows>
              {archive.rows.map((row, i) => (
                <li
                  key={row.index}
                  ref={(el) => {
                    rows.current[i] = el
                  }}
                  className="trace__row"
                >
                  <span className="trace__fig num" {...rev(0, 60)}>
                    {count(row.total)}
                  </span>
                  <span className="trace__label" {...rev(1, 60)}>
                    Vol. {ROMAN[i]} · {row.to >= row.from ? `Entries ${pad(row.from)}–${pad(row.to)}` : 'No entries yet'}
                  </span>
                  <span className="trace__note" {...rev(2, 60)}>
                    {row.lead ? `Led by ${row.lead.title}` : 'Waiting for its first entry'}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <figure className="trace__plot">
            <TracePlot
              points={archive.points}
              stageRef={stage}
              label={`Cumulative endorsements across ${archive.count} entries in logging order, rising to ${archive.total}.`}
            />
            <figcaption ref={readout} className="trace__readout" data-value="0">
              <span className="f trace__caption">Endorsements logged</span>
              <strong ref={value} className="num trace__value">
                0
              </strong>
              <span ref={caption} className="f trace__caption">
                Entry 01
              </span>
            </figcaption>
            <span className="trace__axis f" aria-hidden="true">
              Logging order →
            </span>
          </figure>
        </div>
      </div>
    </section>
  )
}

/* Stage 4: scaling molten polar form --------------------------------------- */

function PolarStage({ user }) {
  const stage = useRef(null)
  const pin = useRef(null)
  useStage(stage, pin)

  return (
    <section ref={stage} className="stage stage--polar" aria-labelledby="polar-title">
      <div ref={pin} className="stage__pin">
        <PolarForms className="stage__light" stageRef={stage} />
        <Hud index={4} />
        <div className="polar">
          <p className="polar__strap f" {...rev(0, 80)}>
            Entry
          </p>
          <Split as="h2" id="polar-title" className="polar__title" text="Read deliberately. Keep what lasts." />
          <Split
            as="p"
            className="lede polar__lede"
            delay={240}
            text={
              user
                ? `Signed in as @${user.username}. The index is one step away.`
                : 'Sign in to log the next entry, endorse the ones that earned it and leave notes for whoever reads it after you.'
            }
          />
          <div className="polar__actions">
            {user ? (
              <Link className="btn btn--bone" to="/blogs" {...rev(3, 80)}>
                Enter the index
              </Link>
            ) : (
              <>
                <Link className="btn btn--bone" to="/login" {...rev(3, 80)}>
                  Sign in to the index
                </Link>
                <Link className="btn" to="/login?mode=register" {...rev(4, 80)}>
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/* Ruled bands -------------------------------------------------------------- */

const METHOD = [
  {
    verb: 'Log',
    body: 'Submit an essay, paper or talk with its author and source URL. Every entry is credited to the contributor who logged it.',
  },
  {
    verb: 'Endorse',
    body: 'One mechanical action, one count. Endorsements rank the index, so durable writing rises and stays in view.',
  },
  {
    verb: 'Annotate',
    body: 'Leave commentary on any entry. Notes are kept as a plain ruled ledger, in the order they were written.',
  },
]

function ExplainerBand() {
  return (
    <section className="band" aria-labelledby="method-title">
      <header className="band__head">
        <p className="band__strap f" {...rev(0, 80)}>
          Method
        </p>
        <Split as="h2" id="method-title" className="band__title" text="Three verbs keep the index honest." />
      </header>
      <div className="cols">
        {METHOD.map(({ verb, body }, i) => (
          <article key={verb} className="col" {...rev(i, 100)}>
            <p className="col__num num">{pad(i + 1)}</p>
            <Split as="h3" className="col__title" text={verb} delay={i * 100} />
            <Split as="p" className="col__body" text={body} delay={i * 100 + 120} />
          </article>
        ))}
      </div>
    </section>
  )
}

function CatalogBand({ showcase, user }) {
  const top = useMemo(() => [...showcase].sort(byLikes).slice(0, 8), [showcase])
  const live = showcase.filter((entry) => entry.source === 'live').length
  const preview = showcase.length - live

  return (
    <section className="band band--alt" aria-labelledby="catalog-title">
      <header className="band__head">
        <p className="band__strap f" {...rev(0, 80)}>
          From the index
        </p>
        <Split as="h2" id="catalog-title" className="band__title" text="The most endorsed entries right now." />
      </header>
      <table className="ruled catalog">
        <caption className="visually-hidden">Most endorsed entries</caption>
        <thead>
          <tr>
            <th scope="col" className="f" {...rev(0, 60)}>
              Entry
            </th>
            <th scope="col" className="f wide-only" {...rev(1, 60)}>
              Author
            </th>
            <th scope="col" className="f col-figure" {...rev(2, 60)}>
              Endorsements
            </th>
          </tr>
        </thead>
        <tbody>
          {top.map((entry, i) => {
            const href = safeHref(entry.url)
            return (
              <tr key={entry.id} {...rev(i, 60, 8)}>
                <td {...rev(0, 40)}>
                  {href ? (
                    <a className="entry-title" href={href} target="_blank" rel="noreferrer">
                      {entry.title}
                    </a>
                  ) : (
                    <span className="entry-title">{entry.title}</span>
                  )}
                  {entry.source === 'preview' && <span className="tag">Preview</span>}
                  <span className="catalog__author narrow-only">{entry.author || 'Unknown author'}</span>
                </td>
                <td className="catalog__author wide-only" {...rev(1, 40)}>
                  {entry.author || 'Unknown author'}
                </td>
                <td className="col-figure" {...rev(2, 40)}>
                  <span className="num catalog__figure">{count(entry.likes)}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="catalog__caption f" {...rev(0, 80)}>
        <span>
          {pad(live)} logged{preview > 0 ? ` · ${pad(preview)} preview entries from the seed catalog` : ''}
        </span>
        <Link to={user ? '/blogs' : '/login'} className="link-rule">
          Open the full index
        </Link>
      </div>
    </section>
  )
}

const FAQ = [
  [
    'Who can read the index?',
    'Anyone can open this page and its live figures. The full index, each entry and its commentary open once you sign in. Registering takes a username, a display name and a password.',
  ],
  [
    'How are entries ranked?',
    'By endorsements, highest first. Entries with the same count keep the order they were logged in.',
  ],
  [
    'Can I remove an entry?',
    'Only the contributor who logged an entry can remove it. Removal is confirmed inline and is permanent; its endorsements and commentary go with it.',
  ],
  [
    'How are passwords stored?',
    'Never as text. Passwords are hashed with bcrypt before they are stored, and a signed JSON Web Token keeps you signed in on this device until you log out.',
  ],
  [
    'What makes a good entry?',
    'Writing that still holds up: essays, papers and talks about the craft of building software, linked to the original source rather than a summary of it.',
  ],
]

function FaqBand() {
  return (
    <section className="band" aria-labelledby="faq-title">
      <header className="band__head">
        <p className="band__strap f" {...rev(0, 80)}>
          Questions
        </p>
        <Split as="h2" id="faq-title" className="band__title" text="Before you sign in." />
      </header>
      <div className="faq">
        {FAQ.map(([question, answer], i) => (
          <details key={question}>
            <summary {...rev(i, 60)}>
              <span>{question}</span>
              <span className="cross" aria-hidden="true" />
            </summary>
            <p className="faq__answer">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

/* Page --------------------------------------------------------------------- */

export default function Landing() {
  const { user } = useSession()
  const { blogs } = useData()
  const showcase = useMemo(() => buildShowcase(blogs), [blogs])
  useTitle(null)

  return (
    <main id="main" tabIndex={-1}>
      <Suspense fallback={<section className="orbit" aria-hidden="true" />}>
        <OrbitHero />
      </Suspense>
      <HeroStage user={user} live={blogs} />
      <WipeStage />
      <TraceStage showcase={showcase} />
      <PolarStage user={user} />
      <ExplainerBand />
      <CatalogBand showcase={showcase} user={user} />
      <FaqBand />
    </main>
  )
}

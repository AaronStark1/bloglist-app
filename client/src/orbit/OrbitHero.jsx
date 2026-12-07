import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import Split from '../components/Split'
import { useData } from '../lib/data'
import { count, pad } from '../lib/format'
import { rev } from '../lib/reveal'
import { useSession } from '../lib/session'
import { OrbitEngine } from './engine'
import { CoverArt, Folio } from './Folio'
import { CATEGORIES, FOLIOS, highlight, searchFolios, withLiveData } from './folios'
import { useReadingList } from './readingList'

const THROWS = ['Nice throw.', 'It always comes back.', 'Gravity: optional.']
const PER_CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c, FOLIOS.filter((f) => f.category === c).length]))

function Marked({ text, query }) {
  return highlight(text, query).map((run, i) => (run.match ? <mark key={i}>{run.text}</mark> : <span key={i}>{run.text}</span>))
}

function Arrow({ direction = 'right' }) {
  return <span className={`glyph-arrow glyph-arrow--${direction}`} aria-hidden="true" />
}

export default function OrbitHero() {
  const { blogs } = useData()
  const { user } = useSession()
  const folios = useMemo(() => withLiveData(FOLIOS, blogs), [blogs])

  const stageRef = useRef(null)
  const lockupRef = useRef(null)
  const folioRefs = useRef([])
  const shadowRefs = useRef([])
  const tooltipRef = useRef(null)
  const flyerRef = useRef(null)
  const miniRef = useRef(null)
  const miniFrontRef = useRef(null)
  const miniBackRef = useRef(null)
  const searchRef = useRef(null)
  const countRef = useRef(null)
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  const openerRef = useRef(null)
  const engineRef = useRef(null)
  const toastTimer = useRef(0)
  const throws = useRef(0)

  const [mode, setMode] = useState('orbit')
  const [category, setCategory] = useState(null)
  const [focus, setFocus] = useState(null)
  const [preview, setPreview] = useState(true)
  const [hover, setHover] = useState(null)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [cursor, setCursor] = useState(0)
  const [listOpen, setListOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [flying, setFlying] = useState(null)
  const [bump, setBump] = useState(0)
  const { saved, add, remove } = useReadingList()

  const focused = focus !== null
  const results = useMemo(() => searchFolios(folios, query).slice(0, 6), [folios, query])
  const showResults = searching && query.trim().length > 0
  const savedFolios = saved.map((id) => folios.find((folio) => folio.id === id)).filter(Boolean)
  const stats = blogs && {
    entries: blogs.length,
    contributors: new Set(blogs.map((blog) => blog.user?.id).filter(Boolean)).size,
  }

  const say = useCallback((text) => {
    window.clearTimeout(toastTimer.current)
    setToast({ text, key: Date.now() })
    toastTimer.current = window.setTimeout(() => setToast(null), 2400)
  }, [])

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const openFocus = useCallback((index) => {
    openerRef.current = document.activeElement
    if (window.scrollY > 0) window.scrollTo(0, 0)
    setListOpen(false)
    setSearching(false)
    setQuery('')
    setCategory((current) => (current && FOLIOS[index].category !== current ? null : current))
    setPreview(true)
    setFocus(index)
  }, [])

  const closeFocus = useCallback(() => {
    setFocus(null)
    window.requestAnimationFrame(() => {
      const opener = openerRef.current
      if (opener && document.contains(opener) && opener !== document.body) opener.focus({ preventScroll: true })
    })
  }, [])

  const step = useCallback((direction) => {
    setFocus((current) => {
      if (current === null) return current
      const order = engineRef.current?.activeOrder() ?? []
      if (!order.length) return current
      const at = Math.max(0, order.indexOf(current))
      return order[(at + direction + order.length) % order.length]
    })
    setPreview(true)
  }, [])

  // The engine calls back through a ref so it always reaches the latest state.
  const handlers = useRef({})
  useLayoutEffect(() => {
    handlers.current = {
      onOpen: openFocus,
      onClose: closeFocus,
      onStep: step,
      onTogglePreview: () => setPreview((open) => !open),
      onThrow: () => say(THROWS[throws.current++ % THROWS.length]),
      onHover: setHover,
      focus,
      listOpen,
    }
  }, [openFocus, closeFocus, step, say, focus, listOpen])

  useEffect(() => {
    const engine = new OrbitEngine({
      stage: stageRef.current,
      lockupEl: lockupRef.current,
      folioEls: folioRefs.current,
      shadowEls: shadowRefs.current,
      tooltipEl: tooltipRef.current,
      flyerEl: flyerRef.current,
      mini: { el: miniRef.current, front: miniFrontRef.current, back: miniBackRef.current },
      covers: FOLIOS.map((folio) => ({ image: folio.image, color: folio.coverColor })),
      tilts: FOLIOS.map((folio) => folio.tilt),
      seeds: FOLIOS.map((folio) => folio.seed),
      callbacks: {
        onOpen: (i) => handlers.current.onOpen(i),
        onClose: () => handlers.current.onClose(),
        onStep: (d) => handlers.current.onStep(d),
        onTogglePreview: () => handlers.current.onTogglePreview(),
        onThrow: () => handlers.current.onThrow(),
        onHover: (i) => handlers.current.onHover(i),
      },
    })
    engineRef.current = engine
    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => engineRef.current?.setActive(FOLIOS.map((folio) => !category || folio.category === category)), [category])
  useEffect(() => engineRef.current?.setMode(mode), [mode])
  useEffect(() => engineRef.current?.setFocus(focus), [focus])
  useEffect(() => engineRef.current?.setPreview(preview), [preview])

  // Flying thumbnail into the Reading List counter; the counter bumps on arrival.
  useLayoutEffect(() => {
    if (flying === null) return
    const folio = FOLIOS[flying]
    engineRef.current?.fly(flying, countRef.current, () => {
      add(folio.id)
      setBump((value) => value + 1)
      setFlying(null)
      say('Saved to your Reading List.')
    })
  }, [flying, add, say])

  // Body scroll locks only while a folio is open in Focus View.
  useEffect(() => {
    if (!focused) return undefined
    const { body, documentElement } = document
    const gap = window.innerWidth - documentElement.clientWidth
    const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
    body.style.overflow = 'hidden'
    if (gap > 0) body.style.paddingRight = `${gap}px`
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      body.style.overflow = previous.overflow
      body.style.paddingRight = previous.paddingRight
    }
  }, [focused])

  useEffect(() => {
    const trapTab = (event) => {
      const root = dialogRef.current
      if (!root) return
      const items = [...root.querySelectorAll('button:not([disabled]), a[href]')]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      const inside = root.contains(document.activeElement)
      if (event.shiftKey && (!inside || document.activeElement === first)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
        event.preventDefault()
        first.focus()
      }
    }

    const onKey = (event) => {
      const typing = event.target.closest?.('input, textarea, select, [contenteditable="true"]')
      const state = handlers.current
      if (state.focus !== null && state.focus !== undefined) {
        if (event.key === 'Escape') {
          event.preventDefault()
          state.onClose()
        } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          state.onStep(event.key === 'ArrowRight' ? 1 : -1)
        } else if (event.key === 'Tab') {
          trapTab(event)
        }
        return
      }
      if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault()
        searchRef.current?.focus()
      } else if (event.key === 'Escape' && state.listOpen) {
        setListOpen(false)
      } else if (!typing && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        const rect = stageRef.current?.getBoundingClientRect()
        if (rect && rect.bottom > 0 && rect.top < window.innerHeight) {
          event.preventDefault()
          engineRef.current?.nudge(event.key === 'ArrowRight' ? 1 : -1)
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!listOpen) return undefined
    const onDown = (event) => {
      if (!event.target.closest('.olist')) setListOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [listOpen])

  const onSearchKey = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setCursor((at) => Math.min(Math.max(results.length - 1, 0), at + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setCursor((at) => Math.max(0, at - 1))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const pick = results[cursor]
      if (pick) openFocus(pick.index)
    } else if (event.key === 'Escape') {
      setQuery('')
      event.currentTarget.blur()
    }
  }

  const toggleSave = (folio) => {
    if (saved.includes(folio.id)) {
      remove(folio.id)
      say('Removed from your Reading List.')
    } else if (flying === null) {
      setFlying(folio.index)
    }
  }

  const shuffle = () => {
    engineRef.current?.shuffle()
    say('Index shuffled.')
  }

  const current = focused ? folios[focus] : null
  const order = focused ? (engineRef.current?.activeOrder() ?? []) : []
  const position = focused ? order.indexOf(focus) + 1 : 0
  const isSaved = current ? saved.includes(current.id) : false

  return (
    <section
      ref={stageRef}
      className="orbit"
      data-mode={mode}
      data-focus={focused ? '' : undefined}
      aria-label="Featured engineering blogs"
    >
      <div className="orbit__floor" aria-hidden="true">
        {FOLIOS.map((folio, i) => (
          <span
            key={folio.id}
            ref={(el) => {
              shadowRefs.current[i] = el
            }}
            className="orbit__shadow"
          />
        ))}
      </div>

      <div className="orbit__space">
        {folios.map((folio, i) => (
          <Folio
            key={folio.id}
            folio={folio}
            ref={(el) => {
              folioRefs.current[i] = el
            }}
            disabled={focused && focus !== i}
            onKeyOpen={(index) => (focus === index ? setPreview((open) => !open) : openFocus(index))}
          />
        ))}
      </div>

      <div ref={lockupRef} className="orbit__lockup" inert={focused}>
        <h1 className="orbit__title" data-rev="words" data-zone>
          <span className="orbit__line">
            <span className="w" style={{ '--i': 0 }}>
              One
            </span>{' '}
            <span className="w" style={{ '--i': 1 }}>
              Index
            </span>{' '}
            <span className="w" style={{ '--i': 2 }}>
              for
            </span>
          </span>{' '}
          <span className="orbit__line">
            <span className="w" style={{ '--i': 3 }}>
              Every
            </span>{' '}
            <button
              type="button"
              className="orbit__mini w"
              style={{ '--i': 4 }}
              onClick={shuffle}
              aria-label="Shuffle the index"
              title="Shuffle the index"
              data-orbit-ui
            >
              <span className="mini__tilt">
                <span ref={miniRef} className="mini__book">
                  <span ref={miniFrontRef} className="mini__face" style={{ backgroundColor: FOLIOS[0].coverColor }}>
                    <img src={FOLIOS[0].image} alt="" draggable={false} onError={(e) => (e.currentTarget.style.opacity = 0)} onLoad={(e) => (e.currentTarget.style.opacity = 1)} />
                  </span>
                  <span ref={miniBackRef} className="mini__face mini__face--back" style={{ backgroundColor: FOLIOS[1].coverColor }}>
                    <img src={FOLIOS[1].image} alt="" draggable={false} onError={(e) => (e.currentTarget.style.opacity = 0)} onLoad={(e) => (e.currentTarget.style.opacity = 1)} />
                  </span>
                </span>
              </span>
            </button>{' '}
            <span className="w" style={{ '--i': 5 }}>
              Curious
            </span>{' '}
            <span className="w" style={{ '--i': 6 }}>
              Mind.
            </span>
          </span>
        </h1>
        <Split
          as="p"
          className="orbit__sub"
          data-zone
          delay={260}
          text="A curated archive of engineering essays, systems notes, and craft monographs."
        />
        <div className="orbit__actions" data-orbit-ui>
          <button type="button" className="btn btn--bone orbit__cta" onClick={() => setMode((m) => (m === 'grid' ? 'orbit' : 'grid'))} {...rev(3, 80)}>
            {mode === 'grid' ? 'Back to Orbit' : 'View Grid'}
            <Arrow />
          </button>
        </div>
        <div className="orbit__chips" role="group" aria-label="Filter by category" data-orbit-ui>
          {CATEGORIES.map((name, i) => (
            <button
              key={name}
              type="button"
              className="chip"
              aria-pressed={category === name}
              onClick={() => setCategory((active) => (active === name ? null : name))}
              {...rev(i + 4, 60)}
            >
              {name}
              <span className="chip__n">{PER_CATEGORY[name]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="orbit__bar" inert={focused}>
        <p className="orbit__count f" {...rev(0, 60)}>
          {stats ? `${pad(stats.entries)} blogs · ${pad(stats.contributors)} contributors` : 'Reading the index'}
        </p>

        <div className="osearch" data-orbit-ui {...rev(1, 60)}>
          <div className="osearch__field">
            <input
              ref={searchRef}
              type="search"
              className="osearch__input"
              placeholder="Search engineering blogs"
              aria-label="Search engineering blogs"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showResults}
              aria-controls="orbit-results"
              aria-activedescendant={showResults && results[cursor] ? `orbit-result-${results[cursor].id}` : undefined}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setCursor(0)
              }}
              onFocus={() => setSearching(true)}
              onBlur={() => setSearching(false)}
              onKeyDown={onSearchKey}
              autoComplete="off"
              spellCheck={false}
            />
            {!query && !searching && (
              <kbd className="osearch__key" aria-hidden="true">
                /
              </kbd>
            )}
          </div>
          {showResults && (
            <ul id="orbit-results" className="osearch__results" role="listbox" aria-label="Matching blogs">
              {results.length > 0 ? (
                results.map((folio, i) => (
                  <li
                    key={folio.id}
                    id={`orbit-result-${folio.id}`}
                    role="option"
                    aria-selected={i === cursor}
                    className="osearch__item"
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setCursor(i)}
                    onClick={() => openFocus(folio.index)}
                  >
                    <span className="osearch__swatch" style={{ backgroundColor: folio.coverColor }} aria-hidden="true" />
                    <span className="osearch__text">
                      <span className="osearch__title">
                        <Marked text={folio.title} query={query} />
                      </span>
                      <span className="osearch__sub">
                        <Marked text={`${folio.author} · ${folio.category} · ${folio.domain}`} query={query} />
                      </span>
                    </span>
                  </li>
                ))
              ) : (
                <li className="osearch__empty" role="option" aria-selected="false" aria-disabled="true">
                  No blogs match “{query.trim()}”.
                </li>
              )}
            </ul>
          )}
        </div>

        <div className="olist" data-orbit-ui {...rev(2, 60)}>
          <button
            type="button"
            className="btn olist__btn"
            aria-expanded={listOpen}
            aria-controls="orbit-list"
            onClick={() => setListOpen((open) => !open)}
          >
            <span>
              <span className="olist__long">Reading </span>List
            </span>
            <span ref={countRef} key={bump} className="olist__count" data-bump={bump > 0 ? '' : undefined}>
              {pad(saved.length)}
            </span>
          </button>
          {listOpen && (
            <div id="orbit-list" className="olist__panel">
              <p className="olist__head f">Reading List · {pad(savedFolios.length)}</p>
              {savedFolios.length === 0 ? (
                <p className="olist__empty">Nothing saved yet. Open a folio and save it for later.</p>
              ) : (
                <ul>
                  {savedFolios.map((folio) => (
                    <li key={folio.id}>
                      <button type="button" className="olist__item" onClick={() => openFocus(folio.index)}>
                        <span className="olist__thumb" style={{ backgroundColor: folio.coverColor }} aria-hidden="true">
                          <img src={folio.image} alt="" onError={(e) => (e.currentTarget.style.opacity = 0)} />
                        </span>
                        <span>
                          <span className="olist__title">{folio.title}</span>
                          <span className="olist__by">{folio.author}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="orbit__hint f" aria-hidden="true" inert={focused}>
        Drag to throw · Drag space to spin · Click to open
      </p>

      <div
        className="orbit__switch"
        role="group"
        aria-label="Layout"
        data-orbit-ui
        inert={focused}
        style={{ '--mode': mode === 'grid' ? 1 : 0 }}
      >
        <span className="orbit__switch-thumb" aria-hidden="true" />
        <button type="button" className="f" aria-pressed={mode === 'orbit'} onClick={() => setMode('orbit')}>
          Orbit
        </button>
        <button type="button" className="f" aria-pressed={mode === 'grid'} onClick={() => setMode('grid')}>
          Grid
        </button>
      </div>

      <p className="orbit__toast" data-shown={toast ? '' : undefined} role="status" aria-live="polite" data-orbit-ui>
        {toast?.text}
      </p>

      <div ref={tooltipRef} className="orbit__tip" data-shown={hover !== null && !focused ? '' : undefined} aria-hidden="true">
        {hover !== null && (
          <>
            <strong>{folios[hover].title}</strong>
            <span>{folios[hover].author}</span>
          </>
        )}
      </div>

      <div ref={flyerRef} className="orbit__flyer" aria-hidden="true">
        {flying !== null && <CoverArt folio={folios[flying]} />}
      </div>

      {current && (
        <div ref={dialogRef} className="ofocus" role="dialog" aria-modal="true" aria-labelledby="ofocus-title">
          <button ref={closeRef} type="button" className="btn ofocus__close" onClick={closeFocus} aria-label="Close" data-orbit-ui>
            <span className="glyph-x" aria-hidden="true" />
          </button>

          <article className="ofocus__panel" data-orbit-ui key={current.id}>
            <p className="ofocus__meta f">
              {current.category} · {current.year}
            </p>
            <h2 id="ofocus-title" className="ofocus__title">
              {current.title}
            </h2>
            <p className="ofocus__by">
              by {current.author} · {current.domain}
            </p>
            <dl className="ofocus__stats">
              <div>
                <dt className="f">Read time</dt>
                <dd className="num ofocus__figure">{current.readMinutes} min</dd>
              </div>
              <div>
                <dt className="f">Endorsements</dt>
                <dd className="num">{count(current.likes)}</dd>
              </div>
              <div>
                <dt className="f">Comments</dt>
                <dd className="num ofocus__figure">{pad(current.comments)}</dd>
              </div>
            </dl>
            <p className="ofocus__note">{current.note}</p>
            {current.comment && (
              <blockquote className="ofocus__quote">
                <p>“{current.comment}”</p>
                <cite className="f">Reader note</cite>
              </blockquote>
            )}
            <div className="ofocus__actions">
              <button type="button" className="btn" aria-pressed={preview} aria-label="Toggle preview" onClick={() => setPreview((open) => !open)}>
                <span>
                  <span className="long-label">Toggle </span>Preview
                </span>
              </button>
              <button
                type="button"
                className={isSaved ? 'btn btn--saved' : 'btn'}
                aria-pressed={isSaved}
                aria-label={isSaved ? 'Saved to Reading List. Remove' : 'Save to Reading List'}
                disabled={flying !== null}
                onClick={() => toggleSave(current)}
              >
                {isSaved ? (
                  <>
                    Saved <span className="glyph-check" aria-hidden="true" />
                  </>
                ) : flying !== null ? (
                  'Saving'
                ) : (
                  <span>
                    Save<span className="long-label"> to Reading List</span>
                  </span>
                )}
              </button>
              <a className="btn btn--bone" href={current.url} target="_blank" rel="noopener noreferrer">
                Read Original
                <Arrow direction="out" />
              </a>
              {user && current.live && (
                <Link className="btn" to={`/blogs/${current.live.id}`}>
                  Open in Index
                </Link>
              )}
            </div>
          </article>

          <div className="ofocus__nav" data-orbit-ui>
            <button type="button" className="btn" onClick={() => step(-1)} aria-label="Previous blog">
              <Arrow direction="left" />
            </button>
            <span className="f">
              {pad(position)} / {pad(order.length)}
            </span>
            <button type="button" className="btn" onClick={() => step(1)} aria-label="Next blog">
              <Arrow />
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

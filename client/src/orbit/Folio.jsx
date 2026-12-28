import { useState } from 'react'
import { count } from '../lib/format'

// Front cover of a folio. The cover colour is always painted and the issue
// code, title and author are always typeset, so the cover reads with or without
// its image. If the image fails, the plate swaps to a typographic fallback, so
// a broken-image icon never shows.
export function CoverArt({ folio }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={folio.light ? 'cover cover--light' : 'cover'} style={{ '--cover': folio.coverColor, '--ratio': folio.ratio }}>
      <div className="cover__head">
        <span className="cover__issue">N°{folio.issue}</span>
        <span className="cover__cat">{folio.category}</span>
      </div>
      <div className="cover__plate">
        {failed ? (
          <span className="cover__fallback">
            <span>{folio.domain}</span>
          </span>
        ) : (
          <img src={folio.image} alt="" draggable={false} decoding="async" onError={() => setFailed(true)} />
        )}
      </div>
      <p className="cover__title">{folio.short}</p>
      <p className="cover__by">{folio.author}</p>
    </div>
  )
}

export function Folio({ folio, ref, onKeyOpen, disabled }) {
  return (
    <div
      ref={ref}
      className="folio"
      data-index={folio.index}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`${folio.title} by ${folio.author}. Open`}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onKeyOpen(folio.index)
        }
      }}
      onClick={(event) => {
        // The engine opens a folio on pointer events. A click made in code brings none
        // (detail 0): assistive tech, or a press that cut a theme transition short.
        if (event.detail === 0 && !disabled) onKeyOpen(folio.index)
      }}
      style={{ '--spine': folio.spineColor, '--endpaper': folio.endpaperColor }}
    >
      <div className="b3d">
        <div className="face front">
          <div className="cv">
            <CoverArt folio={folio} />
          </div>
          <div className="inside">
            <span className="inside__mark">BlogList Index</span>
            <span className="inside__no">N°{folio.issue}</span>
          </div>
        </div>
        <div className="face page1">
          <p className="page1__cat">
            {folio.category} · N°{folio.issue}
          </p>
          <p className="page1__title">{folio.title}</p>
          <p className="page1__note">{folio.note}</p>
          <p className="page1__meta">
            {folio.author}
            <br />
            {folio.readMinutes} min · {count(folio.likes)} endorsements · {folio.year}
          </p>
        </div>
        <div className="face back" />
        <div className="face spine">
          <span>
            {folio.domain} · {folio.year}
          </span>
        </div>
        <div className="face fore" />
        <div className="face top" />
        <div className="face bottom" />
      </div>
    </div>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import LoadState from '../components/LoadState'
import Split from '../components/Split'
import { useData } from '../lib/data'
import { byLikes, count, pad, safeHref, sourceLabel } from '../lib/format'
import { useFailure, useTitle } from '../lib/hooks'
import { useNotify } from '../lib/notify'
import { rev } from '../lib/reveal'
import { useSession } from '../lib/session'

function RemoveControl({ blog }) {
  const { removeBlog } = useData()
  const notify = useNotify()
  const fail = useFailure()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true)
    try {
      await removeBlog(blog.id)
      notify(`Removed “${blog.title}” from the index.`)
      navigate('/blogs', { replace: true })
    } catch (error) {
      fail(error)
      setBusy(false)
      setConfirming(false)
    }
  }

  if (!confirming) {
    return (
      <button type="button" className="btn" onClick={() => setConfirming(true)} {...rev(2, 80)}>
        Remove
      </button>
    )
  }

  return (
    <div className="confirm" role="group" aria-label="Confirm removal">
      <p className="confirm__text f">Remove permanently?</p>
      <button type="button" className="btn btn--bone" onClick={confirm} disabled={busy} autoFocus {...rev(0, 60)}>
        {busy ? 'Removing…' : 'Confirm remove'}
      </button>
      <button type="button" className="btn" onClick={() => setConfirming(false)} disabled={busy} {...rev(1, 60)}>
        Keep entry
      </button>
    </div>
  )
}

function Commentary({ blog }) {
  const { comment } = useData()
  const notify = useNotify()
  const fail = useFailure()
  const [text, setText] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const value = text.trim()
    if (!value) {
      setError('Write something before posting.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await comment(blog.id, value)
      setText('')
      notify('Comment added to the ledger.')
    } catch (failure) {
      fail(failure)
    } finally {
      setBusy(false)
    }
  }

  const comments = blog.comments ?? []

  return (
    <section className="commentary" aria-labelledby="commentary-title">
      <div>
        <p className="f mist" {...rev(0, 80)}>
          Ledger · {pad(comments.length)} {comments.length === 1 ? 'note' : 'notes'}
        </p>
        <Split as="h2" id="commentary-title" className="commentary__title" text="Commentary" />
      </div>
      <div>
        <form className="comment-form" onSubmit={submit} noValidate>
          <label className="visually-hidden" htmlFor="comment-input">
            Add a comment
          </label>
          <input
            id="comment-input"
            className="input"
            placeholder="Add a note to the ledger"
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              if (error) setError(null)
            }}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? 'comment-error' : undefined}
            maxLength={2000}
          />
          <button type="submit" className="btn btn--ember" disabled={busy} {...rev(1, 60)}>
            {busy ? 'Posting…' : 'Post'}
          </button>
        </form>
        {error && (
          <p id="comment-error" className="field__error" style={{ marginTop: '.75rem' }}>
            {error}
          </p>
        )}
        {comments.length === 0 ? (
          <p className="state f">No commentary yet. Start the ledger.</p>
        ) : (
          <ol className="comments" data-comments>
            {comments.map((note, i) => (
              <li key={`${i}:${note}`} className="comment" {...rev(i, 50, 8)}>
                <span className="num">{pad(i + 1)}</span>
                <p className="comment__text">{String(note)}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}

export default function BlogDetail() {
  const { id } = useParams()
  const { blogs, blogsError, loadBlogs, endorse } = useData()
  const { user } = useSession()
  const fail = useFailure()

  const blog = blogs?.find((entry) => entry.id === id)
  const rank = useMemo(() => (blogs ? [...blogs].sort(byLikes).findIndex((entry) => entry.id === id) + 1 : 0), [blogs, id])
  useTitle(blog ? blog.title : 'Entry')

  useEffect(() => {
    loadBlogs()
  }, [loadBlogs])

  if (!blogs) {
    return (
      <main id="main" tabIndex={-1} className="view">
        <LoadState error={blogsError} onRetry={loadBlogs} label="Opening the entry" />
      </main>
    )
  }

  if (!blog) {
    return (
      <main id="main" tabIndex={-1} className="view">
        <p className="view__strap f">
          <Link to="/blogs">Index</Link> <span className="view__strap-rule" aria-hidden="true" /> Missing entry
        </p>
        <Split as="h1" className="view__title" text="This entry is not in the index." />
        <Split as="p" className="view__lede" delay={160} text="It may have been removed by the contributor who logged it." />
        <p style={{ marginTop: '2rem' }}>
          <Link className="btn" to="/blogs" {...rev(2, 80)}>
            Back to the index
          </Link>
        </p>
      </main>
    )
  }

  const href = safeHref(blog.url)
  const mine = Boolean(user && blog.user && blog.user.username === user.username)

  const handleEndorse = async () => {
    try {
      await endorse(blog.id)
    } catch (error) {
      fail(error)
    }
  }

  return (
    <main id="main" tabIndex={-1} className="view">
      <p className="view__strap f" {...rev(0, 80)}>
        <Link to="/blogs">Index</Link>
        <span className="view__strap-rule" aria-hidden="true" />
        Rank {pad(rank)} of {pad(blogs.length)}
      </p>
      <Split as="h1" key={blog.id} className="detail__title" delay={80} text={blog.title} />

      <dl className="meta">
        <div {...rev(0, 80)}>
          <dt className="f">Author</dt>
          <dd>{blog.author || 'Unknown author'}</dd>
        </div>
        <div {...rev(1, 80)}>
          <dt className="f">Source URL</dt>
          <dd>
            {href ? (
              <a className="link-rule" href={href} target="_blank" rel="noreferrer">
                {sourceLabel(href)}
              </a>
            ) : (
              blog.url
            )}
          </dd>
        </div>
        <div {...rev(2, 80)}>
          <dt className="f">Logged by</dt>
          <dd>
            {blog.user ? (
              <Link className="link-rule" to={`/users/${blog.user.id}`}>
                {blog.user.name || blog.user.username} <span className="mist">@{blog.user.username}</span>
              </Link>
            ) : (
              'Unknown contributor'
            )}
          </dd>
        </div>
      </dl>

      <section className="endorse" aria-label="Endorsements">
        <div>
          <p className="endorse__label f" {...rev(0, 80)}>
            Endorsements
          </p>
          <p className="endorse__value num" data-likes {...rev(1, 80)}>
            <span key={blog.likes} className="tick">
              {count(blog.likes)}
            </span>
          </p>
        </div>
        <div className="endorse__actions">
          <button type="button" className="btn" onClick={handleEndorse} {...rev(1, 80)}>
            <span className="cross" aria-hidden="true" />
            Endorse
          </button>
          {mine && <RemoveControl blog={blog} />}
        </div>
      </section>

      <Commentary blog={blog} />
    </main>
  )
}

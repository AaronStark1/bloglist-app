import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import Field from '../components/Field'
import LoadState from '../components/LoadState'
import Split from '../components/Split'
import { useData } from '../lib/data'
import { byLikes, count, normalizeUrl, pad } from '../lib/format'
import { useFailure, useTitle } from '../lib/hooks'
import { useNotify } from '../lib/notify'
import { rev } from '../lib/reveal'
import { useSession } from '../lib/session'

const EMPTY = { title: '', author: '', url: '' }

function SubmitDrawer({ open, onClose }) {
  const { createBlog } = useData()
  const { user } = useSession()
  const notify = useNotify()
  const fail = useFailure()
  const [fields, setFields] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const titleInput = useRef(null)

  useEffect(() => {
    if (open) titleInput.current?.focus({ preventScroll: true })
  }, [open])

  const update = (key) => (event) => {
    const { value } = event.target
    setFields((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    const url = normalizeUrl(fields.url)
    const found = {}
    if (!fields.title.trim()) found.title = 'Every entry needs a title.'
    if (!fields.url.trim()) found.url = 'Link the original source.'
    else if (!url) found.url = 'Use a full web address, like https://example.com/essay.'
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      const blog = await createBlog({ title: fields.title.trim(), author: fields.author.trim(), url })
      notify(`Logged “${blog.title}”.`)
      setFields(EMPTY)
      onClose()
    } catch (error) {
      fail(error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div id="submit-entry" className="drawer" data-open={open ? '' : undefined}>
      <div className="drawer__inner" inert={!open}>
        <form className="drawer__form" onSubmit={submit} noValidate aria-label="Submit an entry">
          <Field
            id="entry-title"
            ref={titleInput}
            label="Title"
            value={fields.title}
            onChange={update('title')}
            error={errors.title}
          />
          <Field id="entry-author" label="Author" value={fields.author} onChange={update('author')} />
          <Field
            id="entry-url"
            label="Source URL"
            type="url"
            inputMode="url"
            placeholder="https://"
            autoCapitalize="none"
            spellCheck={false}
            value={fields.url}
            onChange={update('url')}
            error={errors.url}
          />
          <div className="drawer__actions">
            <button type="submit" className="btn btn--ember" disabled={busy} {...rev(0, 60)}>
              {busy ? 'Logging…' : 'Log entry'}
            </button>
            <button type="button" className="btn btn--quiet" onClick={onClose} {...rev(1, 60)}>
              Cancel
            </button>
            <p className="drawer__hint f">
              Credited to <span className="handle">@{user?.username}</span>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function BlogsIndex() {
  const { blogs, blogsError, loadBlogs, endorse } = useData()
  const fail = useFailure()
  const [open, setOpen] = useState(false)
  const [hold, setHold] = useState(false)
  const holdTimer = useRef(0)
  const order = useRef([])
  useTitle('Index')

  useEffect(() => {
    loadBlogs()
  }, [loadBlogs])

  useEffect(() => () => window.clearTimeout(holdTimer.current), [])

  // Ranked by endorsements. Right after an endorsement the order is held for a
  // moment so the row being clicked doesn't jump out from under the pointer.
  const ranked = useMemo(() => {
    if (!blogs) return []
    if (!hold) return [...blogs].sort(byLikes)
    const byId = new Map(blogs.map((blog) => [blog.id, blog]))
    const kept = order.current.filter((id) => byId.has(id))
    const added = blogs.filter((blog) => !kept.includes(blog.id)).map((blog) => blog.id)
    return [...kept, ...added].map((id) => byId.get(id))
  }, [blogs, hold])

  useEffect(() => {
    order.current = ranked.map((blog) => blog.id)
  }, [ranked])

  const totals = useMemo(
    () => ({
      entries: blogs?.length ?? 0,
      endorsements: (blogs ?? []).reduce((sum, blog) => sum + (blog.likes ?? 0), 0),
    }),
    [blogs]
  )

  const handleEndorse = async (blog) => {
    setHold(true)
    window.clearTimeout(holdTimer.current)
    holdTimer.current = window.setTimeout(() => setHold(false), 1400)
    try {
      await endorse(blog.id)
    } catch (error) {
      fail(error)
    }
  }

  return (
    <main id="main" tabIndex={-1} className="view">
      <header className="view__head">
        <div>
          <p className="view__strap f" {...rev(0, 80)}>
            Index <span className="view__strap-rule" aria-hidden="true" /> Ranked by endorsement
          </p>
          <Split as="h1" className="view__title" delay={80} text="The reading index" />
        </div>
        <dl className="tally">
          <div {...rev(1, 80)}>
            <dt className="f">Entries</dt>
            <dd className="num" data-total-entries>
              {blogs ? count(totals.entries) : '—'}
            </dd>
          </div>
          <div {...rev(2, 80)}>
            <dt className="f">Endorsements</dt>
            <dd className="num" data-total-endorsements>
              {blogs ? count(totals.endorsements) : '—'}
            </dd>
          </div>
        </dl>
      </header>

      <div className="toolbar">
        <p className="f" {...rev(0, 60)}>
          {blogs ? `${pad(ranked.length)} entries · highest endorsed first` : 'Reading the index'}
        </p>
        <button
          type="button"
          className="btn"
          aria-expanded={open}
          aria-controls="submit-entry"
          onClick={() => setOpen((value) => !value)}
          {...rev(1, 60)}
        >
          <span className="cross" aria-hidden="true" />
          {open ? 'Close' : 'Submit entry'}
        </button>
      </div>

      <SubmitDrawer open={open} onClose={() => setOpen(false)} />

      {!blogs ? (
        <LoadState error={blogsError} onRetry={loadBlogs} />
      ) : ranked.length === 0 ? (
        <div className="state">
          <p className="f">The index is empty. Log the first entry.</p>
        </div>
      ) : (
        <table className="ruled ledger">
          <caption className="visually-hidden">Entries ranked by endorsements</caption>
          <thead>
            <tr>
              <th scope="col" className="f col-num" {...rev(0, 60)}>
                No.
              </th>
              <th scope="col" className="f" {...rev(1, 60)}>
                Entry
              </th>
              <th scope="col" className="f wide-only" {...rev(2, 60)}>
                Author
              </th>
              <th scope="col" className="f wide-only" {...rev(3, 60)}>
                Logged by
              </th>
              <th scope="col" className="f col-figure" {...rev(4, 60)}>
                Endorsements
              </th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((blog, i) => (
              <tr key={blog.id} data-entry={blog.id} {...rev(i, 50, 8)}>
                <td className="col-num" {...rev(0, 40)}>
                  <span className="num">{pad(i + 1)}</span>
                </td>
                <td {...rev(1, 40)}>
                  <Link className="entry-title" to={`/blogs/${blog.id}`}>
                    {blog.title}
                  </Link>
                  <p className="ledger__meta narrow-only">
                    {blog.author || 'Unknown author'}
                    {blog.user ? ` · @${blog.user.username}` : ''}
                  </p>
                </td>
                <td className="ledger__author wide-only" {...rev(2, 40)}>
                  {blog.author || 'Unknown author'}
                </td>
                <td className="ledger__who wide-only" {...rev(3, 40)}>
                  {blog.user ? <Link to={`/users/${blog.user.id}`}>@{blog.user.username}</Link> : '—'}
                </td>
                <td className="col-figure" {...rev(4, 40)}>
                  <span className="likes">
                    <span className="num" data-likes>
                      {count(blog.likes)}
                    </span>
                    <button
                      type="button"
                      className="btn endorse-btn"
                      onClick={() => handleEndorse(blog)}
                      aria-label={`Endorse “${blog.title}” (${count(blog.likes)} so far)`}
                      title="Endorse"
                      {...rev(1, 60)}
                    >
                      <span className="cross" aria-hidden="true" />
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}

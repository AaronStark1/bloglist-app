import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router'
import LoadState from '../components/LoadState'
import Split from '../components/Split'
import { useData } from '../lib/data'
import { count, pad } from '../lib/format'
import { useTitle } from '../lib/hooks'
import { rev } from '../lib/reveal'

export default function UserDetail() {
  const { id } = useParams()
  const { users, usersError, loadUsers, blogs } = useData()

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const person = users?.find((candidate) => candidate.id === id)
  useTitle(person ? person.name || person.username : 'Contributor')

  // /api/users populates title, author and url; endorsements come from the index.
  const likes = useMemo(() => new Map((blogs ?? []).map((blog) => [blog.id, blog.likes ?? 0])), [blogs])
  const entries = useMemo(
    () =>
      [...(person?.blogs ?? [])].sort(
        (a, b) => (likes.get(b.id) ?? 0) - (likes.get(a.id) ?? 0) || String(a.id).localeCompare(String(b.id))
      ),
    [person, likes]
  )
  const endorsements = entries.reduce((sum, entry) => sum + (likes.get(entry.id) ?? 0), 0)

  if (!users) {
    return (
      <main id="main" tabIndex={-1} className="view">
        <LoadState error={usersError} onRetry={loadUsers} label="Opening the contributor" />
      </main>
    )
  }

  if (!person) {
    return (
      <main id="main" tabIndex={-1} className="view">
        <p className="view__strap f">
          <Link to="/users">Contributors</Link> <span className="view__strap-rule" aria-hidden="true" /> Unknown
        </p>
        <Split as="h1" className="view__title" text="No contributor by that id." />
        <p style={{ marginTop: '2rem' }}>
          <Link className="btn" to="/users" {...rev(2, 80)}>
            Back to contributors
          </Link>
        </p>
      </main>
    )
  }

  return (
    <main id="main" tabIndex={-1} className="view">
      <header className="view__head">
        <div>
          <p className="view__strap f" {...rev(0, 80)}>
            <Link to="/users">Contributors</Link>
            <span className="view__strap-rule" aria-hidden="true" />
            <span className="handle">@{person.username}</span>
          </p>
          <Split as="h1" key={person.id} className="view__title" delay={80} text={person.name || person.username} />
        </div>
        <dl className="tally">
          <div {...rev(1, 80)}>
            <dt className="f">Entries</dt>
            <dd className="num">{pad(entries.length)}</dd>
          </div>
          <div {...rev(2, 80)}>
            <dt className="f">Endorsements received</dt>
            <dd className="num">{blogs ? count(endorsements) : '—'}</dd>
          </div>
        </dl>
      </header>

      {entries.length === 0 ? (
        <div className="state">
          <p className="f">No entries logged yet.</p>
        </div>
      ) : (
        <table className="ruled contrib">
          <caption className="visually-hidden">Entries logged by {person.name || person.username}</caption>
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
              <th scope="col" className="f col-figure" {...rev(3, 60)}>
                Endorsements
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, i) => (
              <tr key={entry.id} {...rev(i, 50, 8)}>
                <td className="col-num" {...rev(0, 40)}>
                  <span className="num">{pad(i + 1)}</span>
                </td>
                <td {...rev(1, 40)}>
                  <Link className="entry-title" to={`/blogs/${entry.id}`}>
                    {entry.title}
                  </Link>
                  <p className="ledger__meta narrow-only">{entry.author || 'Unknown author'}</p>
                </td>
                <td className="ledger__author wide-only" {...rev(2, 40)}>
                  {entry.author || 'Unknown author'}
                </td>
                <td className="col-figure" {...rev(3, 40)}>
                  <span className="num">{likes.has(entry.id) ? count(likes.get(entry.id)) : '—'}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}

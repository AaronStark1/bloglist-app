import { useEffect, useMemo } from 'react'
import { Link } from 'react-router'
import LoadState from '../components/LoadState'
import Split from '../components/Split'
import { useData } from '../lib/data'
import { count, pad } from '../lib/format'
import { useTitle } from '../lib/hooks'
import { rev } from '../lib/reveal'

const nameOf = (person) => person.name || person.username

export default function Users() {
  const { users, usersError, loadUsers } = useData()
  useTitle('Contributors')

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const directory = useMemo(
    () =>
      [...(users ?? [])].sort(
        (a, b) => (b.blogs?.length ?? 0) - (a.blogs?.length ?? 0) || nameOf(a).localeCompare(nameOf(b))
      ),
    [users]
  )
  const entries = directory.reduce((sum, person) => sum + (person.blogs?.length ?? 0), 0)

  return (
    <main id="main" tabIndex={-1} className="view">
      <header className="view__head">
        <div>
          <p className="view__strap f" {...rev(0, 80)}>
            Contributors <span className="view__strap-rule" aria-hidden="true" /> Who keeps the index
          </p>
          <Split as="h1" className="view__title" delay={80} text="The contributors" />
        </div>
        <dl className="tally">
          <div {...rev(1, 80)}>
            <dt className="f">Contributors</dt>
            <dd className="num">{users ? count(directory.length) : '—'}</dd>
          </div>
          <div {...rev(2, 80)}>
            <dt className="f">Entries logged</dt>
            <dd className="num">{users ? count(entries) : '—'}</dd>
          </div>
        </dl>
      </header>

      {!users ? (
        <LoadState error={usersError} onRetry={loadUsers} label="Reading the directory" />
      ) : (
        <table className="ruled directory">
          <caption className="visually-hidden">Contributors and the number of entries each has logged</caption>
          <thead>
            <tr>
              <th scope="col" className="f col-num" {...rev(0, 60)}>
                No.
              </th>
              <th scope="col" className="f" {...rev(1, 60)}>
                Contributor
              </th>
              <th scope="col" className="f wide-only" {...rev(2, 60)}>
                Handle
              </th>
              <th scope="col" className="f col-figure" {...rev(3, 60)}>
                Entries
              </th>
            </tr>
          </thead>
          <tbody>
            {directory.map((person, i) => (
              <tr key={person.id} data-user={person.username} {...rev(i, 50, 8)}>
                <td className="col-num" {...rev(0, 40)}>
                  <span className="num">{pad(i + 1)}</span>
                </td>
                <td {...rev(1, 40)}>
                  <Link className="entry-title" to={`/users/${person.id}`}>
                    {nameOf(person)}
                  </Link>
                  <p className="handle f narrow-only">@{person.username}</p>
                </td>
                <td className="handle f wide-only" {...rev(2, 40)}>
                  @{person.username}
                </td>
                <td className="col-figure" {...rev(3, 40)}>
                  <span className="num" data-entry-count>
                    {pad(person.blogs?.length ?? 0)}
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

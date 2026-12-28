import { startTransition, useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useNotify } from '../lib/notify'
import { rev } from '../lib/reveal'
import { useSession } from '../lib/session'
import ThemeToggle from './ThemeToggle'
import Wordmark from './Wordmark'

const APP_LINKS = [
  { to: '/blogs', label: 'Index' },
  { to: '/users', label: 'Contributors' },
  { to: '/', label: 'Landing', end: true },
]

export default function TopBar() {
  const { user, signOut } = useSession()
  const notify = useNotify()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname, user])

  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (event) => event.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  // Router location updates run in a transition. Signing out in the same
  // transition commits both together; otherwise a protected route renders once
  // without a user and RequireAuth's redirect to /login replaces this navigation.
  const logOut = () => {
    startTransition(() => {
      signOut()
      navigate('/')
    })
    notify('Signed out. The index stays open on the landing page.')
  }

  const links = user ? APP_LINKS : pathname === '/login' ? [APP_LINKS[2]] : []

  const navLinks = (prefix) =>
    links.map(({ to, label, end }, i) => (
      <NavLink key={`${prefix}${to}`} to={to} end={end} className="bar__link f" {...rev(i + 1)}>
        {label}
      </NavLink>
    ))

  return (
    <>
      <header className="bar" data-authed={user ? '' : undefined}>
        <Link to={user ? '/blogs' : '/'} className="bar__brand" aria-label="BlogList home" {...rev(0)}>
          <Wordmark />
        </Link>

        <nav className="bar__nav" aria-label="Primary">
          {navLinks('bar')}
          {!user && pathname !== '/login' && (
            <Link to="/login" className="btn" {...rev(1)}>
              Sign in
            </Link>
          )}
        </nav>

        {user && (
          <div className="bar__session">
            <span className="bar__handle handle f" title={user.name || user.username}>
              @{user.username}
            </span>
            <button type="button" className="btn" onClick={logOut} {...rev(4)}>
              Log out
            </button>
          </div>
        )}

        {/* Outside the nav and the session block, which phones fold into the menu. */}
        <ThemeToggle {...rev(user ? 5 : 2)} />

        {user && (
          <button
            type="button"
            className="btn bar__menu"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen((open) => !open)}
            {...rev(1)}
          >
            Menu <span className="cross" aria-hidden="true" />
          </button>
        )}
      </header>

      {user && (
        <div id="site-menu" className="menu" data-open={menuOpen ? '' : undefined} inert={!menuOpen}>
          <div className="menu__inner">
            <nav className="menu__list" aria-label="Primary (menu)">
              {navLinks('menu')}
              <div className="menu__session">
                <span className="bar__handle handle f">@{user.username}</span>
                <button type="button" className="btn" onClick={logOut} {...rev(4)}>
                  Log out
                </button>
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  )
}

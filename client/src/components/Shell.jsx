import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import Footer from './Footer'
import TopBar from './TopBar'

export default function Shell() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a className="skip f" href="#main">
        Skip to content
      </a>
      <TopBar />
      <div className={pathname === '/' ? 'page page--landing' : 'page'}>
        <Outlet />
        <Footer />
      </div>
    </>
  )
}

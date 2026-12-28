import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { repaintPainters } from './frame'
import { invalidateCanvasPalette } from './palette'
import { targetTheme, transitionTheme } from './themeTransition'

// Also read by the pre-paint script in index.html, which sets data-theme first.
const STORAGE_KEY = 'bloglist-theme'

const ThemeContext = createContext(null)

const asTheme = (value) => (value === 'light' ? 'light' : 'dark')

function readSavedTheme() {
  try {
    return asTheme(localStorage.getItem(STORAGE_KEY))
  } catch {
    return 'dark'
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => asTheme(document.documentElement.dataset.theme))
  const themeRef = useRef(theme) // the theme applied to the DOM right now

  // The whole change in one synchronous step. The page may be snapshotted right
  // after it, so React and the canvases must already show the new theme.
  const commit = useCallback((next, persist) => {
    const root = document.documentElement
    themeRef.current = next
    root.dataset.theme = next
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next)
      } catch {
        // storage full or blocked: the theme still holds for this visit
      }
    }
    flushSync(() => setThemeState(next))
    const ground = getComputedStyle(root).getPropertyValue('--ink').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground)
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', next)
    invalidateCanvasPalette()
    repaintPainters()
  }, [])

  /** `toggle` is the pressed theme toggle, if any: the new theme opens from it. */
  const setTheme = useCallback(
    (value, { toggle = null, persist = true } = {}) => {
      const next = asTheme(value)
      if (next === (targetTheme() ?? themeRef.current)) return
      transitionTheme({ theme: next, toggle, commit: () => commit(next, persist) })
    },
    [commit]
  )

  // A run in flight may not have committed yet, so turn round from where it is heading.
  const toggleTheme = useCallback(
    (event) => {
      const next = (targetTheme() ?? themeRef.current) === 'dark' ? 'light' : 'dark'
      setTheme(next, { toggle: event?.currentTarget ?? null })
    },
    [setTheme]
  )

  // Keep several open tabs on the same theme.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) setTheme(readSavedTheme(), { persist: false })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [setTheme])

  const value = useMemo(() => ({ theme, setTheme, toggleTheme }), [theme, setTheme, toggleTheme])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = () => useContext(ThemeContext)

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

const NotifyContext = createContext(() => {})

const DURATION = { ok: 4200, error: 7000 }

export function NotifyProvider({ children }) {
  const [note, setNote] = useState(null)
  const [shown, setShown] = useState(false)
  const timer = useRef(0)

  const dismiss = useCallback(() => {
    window.clearTimeout(timer.current)
    setShown(false)
  }, [])

  const notify = useCallback((text, kind = 'ok') => {
    window.clearTimeout(timer.current)
    setNote({ text, kind, at: Date.now() })
    setShown(true)
    timer.current = window.setTimeout(() => setShown(false), DURATION[kind] ?? DURATION.ok)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const kind = note?.kind ?? 'ok'
  return (
    <NotifyContext.Provider value={notify}>
      {children}
      <div
        className="status"
        data-kind={kind}
        data-shown={shown ? '' : undefined}
        role="status"
        aria-live={kind === 'error' ? 'assertive' : 'polite'}
        aria-atomic="true"
      >
        <span className="status__kind f">{kind === 'error' ? 'Error' : 'Logged'}</span>
        <p className="status__text">{note?.text}</p>
        <button
          type="button"
          className="status__close f"
          onClick={dismiss}
          tabIndex={shown ? 0 : -1}
          aria-label="Dismiss notification"
        >
          Close
        </button>
      </div>
    </NotifyContext.Provider>
  )
}

export const useNotify = () => useContext(NotifyContext)

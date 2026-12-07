import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, setToken } from './api'

// Same key the previous client used, so existing sign-ins survive the revamp.
const STORAGE_KEY = 'loggedBlogListAppUser'

const SessionContext = createContext(null)

function readStoredSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    return session && typeof session.token === 'string' && session.username ? session : null
  } catch {
    return null
  }
}

export function SessionProvider({ children }) {
  const [user, setUser] = useState(() => {
    const session = readStoredSession()
    setToken(session?.token)
    return session
  })

  const signIn = useCallback(async ({ username, password }) => {
    const session = await api.login({ username, password })
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    setToken(session.token)
    setUser(session)
    return session
  }, [])

  const register = useCallback(
    async ({ name, username, password }) => {
      await api.register({ name, username, password })
      return signIn({ username, password })
    },
    [signIn]
  )

  const signOut = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setToken(null)
    setUser(null)
  }, [])

  // Keep several open tabs on the same session.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return
      const session = readStoredSession()
      setToken(session?.token)
      setUser(session)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo(() => ({ user, signIn, register, signOut }), [user, signIn, register, signOut])
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export const useSession = () => useContext(SessionContext)

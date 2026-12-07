import { useCallback, useEffect, useState } from 'react'

// Saved folio ids, kept in localStorage and shared between open tabs.
const KEY = 'bloglist.readingList'

function read() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function useReadingList() {
  const [saved, setSaved] = useState(read)

  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === KEY || event.key === null) setSaved(read())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const write = useCallback((next) => {
    setSaved(next)
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // storage full or blocked: the list still works for this visit
    }
  }, [])

  const add = useCallback((id) => write([...read().filter((saved) => saved !== id), id]), [write])
  const remove = useCallback((id) => write(read().filter((saved) => saved !== id)), [write])

  return { saved, add, remove }
}

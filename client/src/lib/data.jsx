import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api'

const DataContext = createContext(null)

export function DataProvider({ children }) {
  const [blogs, setBlogs] = useState(null)
  const [blogsError, setBlogsError] = useState(null)
  const [users, setUsers] = useState(null)
  const [usersError, setUsersError] = useState(null)

  // Mirror of `blogs` that is current even between renders (rapid endorsements).
  const blogsRef = useRef(null)
  const apply = useCallback((update) => {
    blogsRef.current = update(blogsRef.current)
    setBlogs(blogsRef.current)
  }, [])
  const patch = useCallback(
    (id, change) => apply((list) => list && list.map((blog) => (blog.id === id ? change(blog) : blog))),
    [apply]
  )

  const loadBlogs = useCallback(async () => {
    try {
      const list = await api.blogs()
      apply(() => list)
      setBlogsError(null)
    } catch (error) {
      setBlogsError(error)
    }
  }, [apply])

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await api.users())
      setUsersError(null)
    } catch (error) {
      setUsersError(error)
    }
  }, [])

  // GET /api/blogs is public: the landing page uses it for live figures too.
  useEffect(() => {
    loadBlogs()
  }, [loadBlogs])

  const createBlog = useCallback(
    async (fields) => {
      const blog = await api.createBlog(fields)
      apply((list) => [...(list ?? []), blog])
      return blog
    },
    [apply]
  )

  // Optimistic +1. Requests for one entry run one after another so the server
  // sees increasing counts; the server's copy is applied once the queue drains.
  const queues = useRef(new Map())
  const endorse = useCallback(
    async (id) => {
      const current = blogsRef.current?.find((blog) => blog.id === id)
      if (!current) return
      const likes = (current.likes ?? 0) + 1
      patch(id, (blog) => ({ ...blog, likes }))

      const queue = queues.current.get(id) ?? { pending: 0, tail: Promise.resolve() }
      queue.pending += 1
      const request = queue.tail.then(() => api.setLikes(id, likes))
      queue.tail = request.catch(() => {})
      queues.current.set(id, queue)

      const settle = () => {
        queue.pending -= 1
        if (queue.pending === 0) queues.current.delete(id)
        return queue.pending === 0
      }
      try {
        const saved = await request
        if (settle()) patch(id, (blog) => ({ ...blog, ...saved }))
      } catch (error) {
        settle()
        patch(id, (blog) => ({ ...blog, likes: Math.max(0, (blog.likes ?? 1) - 1) }))
        throw error
      }
    },
    [patch]
  )

  // The comments route answers with an unpopulated blog: keep our populated user.
  const comment = useCallback(
    async (id, text) => {
      const saved = await api.comment(id, text)
      patch(id, (blog) => ({ ...blog, comments: saved.comments }))
    },
    [patch]
  )

  const removeBlog = useCallback(
    async (id) => {
      await api.removeBlog(id)
      apply((list) => list && list.filter((blog) => blog.id !== id))
    },
    [apply]
  )

  const value = useMemo(
    () => ({
      blogs,
      blogsError,
      loadBlogs,
      users,
      usersError,
      loadUsers,
      createBlog,
      endorse,
      comment,
      removeBlog,
    }),
    [blogs, blogsError, loadBlogs, users, usersError, loadUsers, createBlog, endorse, comment, removeBlog]
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export const useData = () => useContext(DataContext)

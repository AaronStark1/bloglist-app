// Thin fetch wrapper around the Express API. Every contract is the backend's own:
// see controllers/ for the routes and payloads.

let token = null

export const setToken = (value) => {
  token = value || null
}

// 401s that mean the session itself is no longer valid. DELETE also answers 401
// when the caller isn't the creator; that one must not sign anybody out.
const SESSION_ERRORS = new Set(['token invalid', 'token missing', 'user not found'])

const FRIENDLY = {
  'invalid username or password': 'Invalid username or password.',
  'expected `username` to be unique': 'That username is taken. Choose another one.',
  'username and password are required': 'Username and password are required.',
  'username and password must be at least 3 characters long':
    'Username and password need at least 3 characters each.',
  'not authorized to delete this blog': 'Only the contributor who logged this entry can remove it.',
  'blog not found': 'That entry is no longer in the index.',
  'malformatted id': 'That entry id is not valid.',
  'token invalid': 'Your session has expired. Sign in again.',
  'token missing': 'Sign in to do that.',
  'user not found': 'Your account no longer exists. Sign in again.',
}

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.expired = status === 401 && SESSION_ERRORS.has(code)
  }
}

const describe = (status, code) => {
  if (code && FRIENDLY[code]) return FRIENDLY[code]
  if (code) return code.charAt(0).toUpperCase() + code.slice(1)
  if (status >= 500) return 'The server hit an error. Try again in a moment.'
  return `Request failed (${status}).`
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('The server could not be reached. Check your connection and try again.', 0)
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const code = typeof data?.error === 'string' ? data.error : undefined
    throw new ApiError(describe(response.status, code), response.status, code)
  }
  return data
}

export const api = {
  login: ({ username, password }) => request('/login', { method: 'POST', body: { username, password } }),
  register: ({ username, name, password }) =>
    request('/users', { method: 'POST', body: { username, name, password } }),
  users: () => request('/users'),
  blogs: () => request('/blogs'),
  createBlog: ({ title, author, url }) => request('/blogs', { method: 'POST', body: { title, author, url } }),
  setLikes: (id, likes) => request(`/blogs/${id}`, { method: 'PUT', body: { likes } }),
  comment: (id, comment) => request(`/blogs/${id}/comments`, { method: 'POST', body: { comment } }),
  removeBlog: (id) => request(`/blogs/${id}`, { method: 'DELETE' }),
}

import catalog from '@seed'
import { normalizeTitle } from './format'

// The landing page shows live entries. While the index holds fewer than this,
// the bands are topped up from the seed catalog, flagged as previews.
export const SHOWCASE_MINIMUM = 12

const byLoggingOrder = (a, b) => String(a.id).localeCompare(String(b.id))

export function buildShowcase(liveBlogs) {
  const live = (liveBlogs ?? [])
    .map((blog) => ({
      id: blog.id,
      title: blog.title,
      author: blog.author,
      url: blog.url,
      likes: blog.likes ?? 0,
      source: 'live',
    }))
    .sort(byLoggingOrder)

  if (live.length >= SHOWCASE_MINIMUM) return live

  const taken = new Set(live.map((entry) => normalizeTitle(entry.title)))
  const previews = []
  for (const entry of catalog.entries) {
    if (live.length + previews.length >= SHOWCASE_MINIMUM) break
    if (taken.has(normalizeTitle(entry.title))) continue
    taken.add(normalizeTitle(entry.title))
    previews.push({
      id: `preview-${previews.length + 1}`,
      title: entry.title,
      author: entry.author,
      url: entry.url,
      likes: entry.likes,
      source: 'preview',
    })
  }
  return [...live, ...previews]
}

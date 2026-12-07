const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** Zero-padded index numeral: 7 → "07". */
export const pad = (value, width = 2) => String(Math.max(0, Math.trunc(value))).padStart(width, '0')

export const count = (value) => integer.format(Math.round(value ?? 0))

export const normalizeTitle = (title) => String(title ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

/** Ranking used everywhere: endorsements descending, ties in logging order. */
export const byLikes = (a, b) => (b.likes ?? 0) - (a.likes ?? 0) || String(a.id).localeCompare(String(b.id))

/** Only http(s) links are rendered as links; anything else stays plain text. */
export function safeHref(url) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null
  } catch {
    return null
  }
}

/** "martinfowler.com/articles/mocksArentStubs.html" style label for a URL. */
export function sourceLabel(url) {
  try {
    const parsed = new URL(url)
    const path = parsed.pathname === '/' ? '' : decodeURIComponent(parsed.pathname)
    return `${parsed.host.replace(/^www\./, '')}${path}`
  } catch {
    return String(url ?? '')
  }
}

/** Accepts "example.com/post" as https://example.com/post; null if unusable. */
export function normalizeUrl(input) {
  const value = String(input ?? '').trim()
  if (!value) return null
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`
  const href = safeHref(candidate)
  if (!href) return null
  return new URL(href).hostname.includes('.') || new URL(href).hostname === 'localhost' ? href : null
}

export const ROMAN = ['I', 'II', 'III', 'IV', 'V']

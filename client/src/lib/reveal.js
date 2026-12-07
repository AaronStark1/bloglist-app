// Per-atom reveal choreography.
//
// Every element tagged [data-rev] is watched by ONE IntersectionObserver
// (threshold 0.12). When it intersects it gets [data-in] and is released; CSS
// does the rest. The attribute is one React never renders, so re-renders can't
// strip it. A MutationObserver hands the observer whatever React mounts later.
// With prefers-reduced-motion everything is revealed immediately.

const SELECTOR = '[data-rev]'
let started = false

const eachTagged = (node, fn) => {
  if (node.nodeType !== 1) return
  if (node.matches(SELECTOR)) fn(node)
  node.querySelectorAll(SELECTOR).forEach(fn)
}

const reveal = (el) => el.setAttribute('data-in', '')

export function startReveal(root = document.body) {
  if (started) return
  started = true

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || !('IntersectionObserver' in window)) {
    eachTagged(root, reveal)
    new MutationObserver((records) => {
      for (const record of records) record.addedNodes.forEach((node) => eachTagged(node, reveal))
    }).observe(root, { childList: true, subtree: true })
    return
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        reveal(entry.target)
        observer.unobserve(entry.target)
      }
    },
    { threshold: 0.12 }
  )

  const watch = (el) => {
    if (!el.hasAttribute('data-in')) observer.observe(el)
  }

  eachTagged(root, watch)
  new MutationObserver((records) => {
    for (const record of records) {
      record.removedNodes.forEach((node) => eachTagged(node, (el) => observer.unobserve(el)))
      record.addedNodes.forEach((node) => eachTagged(node, watch))
    }
  }).observe(root, { childList: true, subtree: true })
}

/**
 * Props that tag an atom for reveal with a staggered delay (--d). Steps fall in
 * the 40–100ms range; the index is capped so long tables don't lag behind.
 */
export function rev(index = 0, step = 60, cap = 10, style) {
  return {
    'data-rev': '',
    style: { ...style, '--d': `${Math.min(index, cap) * step}ms` },
  }
}

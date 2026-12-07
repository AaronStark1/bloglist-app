// Splits copy into per-word inline-block spans that rise 0.4em on a 36ms
// incremental delay once the host is revealed. `parts` lets a clause carry its
// own class (e.g. an ember clause) while the word count runs on across parts.
// `host={false}` renders bare words for a parent that owns the reveal.
export default function Split({ as: Tag = 'span', text = '', parts, delay = 0, host = true, style, ...rest }) {
  const segments = parts ?? [text]
  const nodes = []
  let index = 0

  segments.forEach((segment, s) => {
    const { text: words, className: tone } = typeof segment === 'string' ? { text: segment } : segment
    String(words)
      .split(/\s+/)
      .filter(Boolean)
      .forEach((word, w) => {
        if (index > 0) nodes.push(' ')
        nodes.push(
          <span key={`${s}.${w}`} className={tone ? `w ${tone}` : 'w'} style={{ '--i': index }}>
            {word}
          </span>
        )
        index += 1
      })
  })

  const hostProps = host ? { 'data-rev': 'words', style: { ...style, '--d': `${delay}ms` } } : { style }
  return (
    <Tag {...hostProps} {...rest}>
      {nodes}
    </Tag>
  )
}

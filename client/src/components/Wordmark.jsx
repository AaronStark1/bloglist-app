// "BlogList", split down the middle: the first half in bone, the second in ember.
export default function Wordmark({ as: Tag = 'span', poster = false, className = '', ...rest }) {
  const classes = ['wordmark', poster && 'wordmark--poster', className].filter(Boolean).join(' ')
  return (
    <Tag className={classes} {...rest}>
      Blog<span className="wordmark__heat">List</span>
    </Tag>
  )
}

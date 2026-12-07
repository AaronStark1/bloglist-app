import { rev } from '../lib/reveal'

export default function LoadState({ error, onRetry, label = 'Loading the index' }) {
  if (error) {
    return (
      <div className="state" role="alert">
        <p className="f">Could not load. {error.message}</p>
        {onRetry && (
          <button type="button" className="btn" onClick={onRetry} {...rev(1, 60)}>
            Retry
          </button>
        )}
      </div>
    )
  }
  return (
    <div className="state" role="status">
      <span className="state__scan" aria-hidden="true" />
      <p className="f">{label}</p>
    </div>
  )
}

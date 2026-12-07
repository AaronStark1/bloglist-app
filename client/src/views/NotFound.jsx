import { Link } from 'react-router'
import Split from '../components/Split'
import { useTitle } from '../lib/hooks'
import { rev } from '../lib/reveal'

export default function NotFound() {
  useTitle('Not found')
  return (
    <main id="main" tabIndex={-1} className="view">
      <p className="view__strap f" {...rev(0, 80)}>
        Error <span className="view__strap-rule" aria-hidden="true" /> Not in the index
      </p>
      <p className="num missing__code" {...rev(1, 80)}>
        404
      </p>
      <Split as="h1" className="view__title" delay={120} text="This page is not in the index." />
      <p style={{ marginTop: '2rem' }}>
        <Link className="btn" to="/" {...rev(3, 80)}>
          Back to the landing
        </Link>
      </p>
    </main>
  )
}

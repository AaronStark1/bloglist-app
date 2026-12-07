import { Link } from 'react-router'
import { rev } from '../lib/reveal'
import Wordmark from './Wordmark'

export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot__item" {...rev(0, 80)}>
        <Wordmark className="foot__brand" />
        <p className="f" style={{ marginTop: '.75rem' }}>
          An index of engineering writing
        </p>
      </div>
      <div className="foot__item f" {...rev(1, 80)}>
        <Link to="/blogs">Index</Link>
        <br />
        <Link to="/users">Contributors</Link>
      </div>
      <p className="foot__item f" {...rev(2, 80)}>
        Set in Unbounded
        <br />
        and Manrope
      </p>
      <p className="foot__item f" {...rev(3, 80)}>
        © {new Date().getFullYear()} BlogList
      </p>
    </footer>
  )
}

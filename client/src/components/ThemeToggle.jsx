import { useId } from 'react'
import { useTheme } from '../lib/theme'

// Sun rays as [x1, y1, x2, y2], axes first. In the moon pose CSS draws them in
// towards the centre, one after another.
const RAYS = [
  [12, 1.5, 12, 3.5],
  [12, 20.5, 12, 22.5],
  [1.5, 12, 3.5, 12],
  [20.5, 12, 22.5, 12],
  [4.58, 4.58, 6, 6],
  [18, 18, 19.42, 19.42],
  [4.58, 19.42, 6, 18],
  [18, 6, 19.42, 4.58],
]

// The icon shows the action: a sun on the dark theme, a moon on the light one. The
// poses and the morph between them are in shell.css, timed by the aperture's tokens.
export default function ThemeToggle(props) {
  const { theme, toggleTheme } = useTheme()
  const maskId = useId()
  const dark = theme === 'dark'

  return (
    <button
      type="button"
      className="theme-toggle"
      data-theme-toggle
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={toggleTheme}
      onAnimationEnd={(event) => event.currentTarget.classList.remove('is-detent')}
      {...props}
    >
      <svg className="theme-toggle__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <mask id={maskId}>
          <rect x="-6" y="-6" width="36" height="36" fill="white" />
          <circle className="theme-toggle__bite" r="7.2" fill="black" />
        </mask>
        <g className="theme-toggle__tilt">
          <circle className="theme-toggle__core" cx="12" cy="12" fill="currentColor" mask={`url(#${maskId})`} />
          <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="square">
            {RAYS.map(([x1, y1, x2, y2], i) => (
              <line key={i} className="theme-toggle__ray" style={{ '--i': i }} x1={x1} y1={y1} x2={x2} y2={y2} />
            ))}
          </g>
        </g>
      </svg>
    </button>
  )
}

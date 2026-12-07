import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import EmberField from '../components/EmberField'
import Field from '../components/Field'
import Split from '../components/Split'
import { useTitle } from '../lib/hooks'
import { useNotify } from '../lib/notify'
import { rev } from '../lib/reveal'
import { useSession } from '../lib/session'

const COPY = {
  signin: {
    strap: 'Access',
    title: 'Return to the index.',
    lede: 'Sign in to log entries, endorse the ones that earned it and add to the commentary.',
    submit: 'Sign in',
    busy: 'Signing in',
  },
  register: {
    strap: 'Registration',
    title: 'Join the index.',
    lede: 'One account to log what you read. Your entries are credited to your handle.',
    submit: 'Create account',
    busy: 'Creating account',
  },
}

function validate(mode, { name, username, password }) {
  const errors = {}
  if (mode === 'register' && !name.trim()) errors.name = 'Add the name other readers will see.'
  if (username.trim().length < 3) errors.username = 'Usernames have at least 3 characters.'
  if (password.length < 3) errors.password = 'Passwords have at least 3 characters.'
  return errors
}

export default function Auth() {
  const { user, signIn, register } = useSession()
  const notify = useNotify()
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') === 'register' ? 'register' : 'signin'
  const copy = COPY[mode]

  const [fields, setFields] = useState({ name: '', username: '', password: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [busy, setBusy] = useState(false)
  useTitle(mode === 'register' ? 'Register' : 'Sign in')

  const destination = location.state?.from?.pathname ?? '/blogs'
  if (user && !busy) return <Navigate to={destination} replace />

  const switchMode = (next) => {
    if (next === mode) return
    setParams(next === 'register' ? { mode: 'register' } : {}, { replace: true, state: location.state })
    setErrors({})
    setFormError(null)
  }

  const update = (key) => (event) => {
    const { value } = event.target
    setFields((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    const found = validate(mode, fields)
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0) return

    setBusy(true)
    try {
      const credentials = { username: fields.username.trim(), password: fields.password }
      const session =
        mode === 'register'
          ? await register({ ...credentials, name: fields.name.trim() })
          : await signIn(credentials)
      notify(
        mode === 'register'
          ? `Welcome, ${session.name || session.username}. Your account is ready.`
          : `Signed in as @${session.username}.`
      )
      navigate(destination, { replace: true })
    } catch (error) {
      setFormError(error.message)
      notify(error.message, 'error')
      setBusy(false)
    }
  }

  return (
    <main id="main" tabIndex={-1} className="auth">
      <section className="auth__accent" aria-labelledby="auth-title">
        <EmberField className="stage__light" count={3} intensity={0.9} />
        <p className="f mist" key={`strap-${mode}`} {...rev(0, 80)}>
          {copy.strap}
        </p>
        <Split as="h1" id="auth-title" key={`title-${mode}`} className="auth__title" text={copy.title} />
        <Split as="p" key={`lede-${mode}`} className="lede" delay={160} text={copy.lede} />
      </section>

      <section className="auth__panel">
        <form className="auth__form" onSubmit={submit} noValidate aria-labelledby="auth-title">
          <div className="toggle" role="group" aria-label="Choose how to continue" style={{ '--mode': mode === 'register' ? 1 : 0 }}>
            <span className="toggle__thumb" aria-hidden="true" />
            <button type="button" className="f" aria-pressed={mode === 'signin'} onClick={() => switchMode('signin')} {...rev(0)}>
              Sign in
            </button>
            <button
              type="button"
              className="f"
              aria-pressed={mode === 'register'}
              onClick={() => switchMode('register')}
              {...rev(1)}
            >
              Register
            </button>
          </div>

          {mode === 'register' && (
            <Field
              id="auth-name"
              label="Display name"
              autoComplete="name"
              value={fields.name}
              onChange={update('name')}
              error={errors.name}
            />
          )}
          <Field
            id="auth-username"
            label="Username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={fields.username}
            onChange={update('username')}
            error={errors.username}
          />
          <Field
            id="auth-password"
            label="Password"
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={fields.password}
            onChange={update('password')}
            error={errors.password}
          />

          {formError && (
            <p className="field__error" role="alert">
              {formError}
            </p>
          )}

          <button type="submit" className="btn btn--ember" disabled={busy} {...rev(2)}>
            {busy ? `${copy.busy}…` : copy.submit}
          </button>
          <p className="auth__note f">
            {mode === 'register' ? 'Usernames and passwords need 3+ characters' : 'Passwords are checked against a bcrypt hash'}
          </p>
        </form>
      </section>
    </main>
  )
}

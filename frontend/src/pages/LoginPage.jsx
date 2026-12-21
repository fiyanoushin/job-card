import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { APP_TITLE } from '../constants'

export default function LoginPage() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const goTo = location.state?.from?.pathname || '/'

  const [loginName, setLoginName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={goTo} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    if (!loginName.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await signIn(loginName, password)
      navigate(goTo, { replace: true })
    } catch (err) {
      const status = err.response?.status
      if (!err.response) setError('Cannot reach the server. Please try again in a moment.')
      else if (status === 429) setError('Too many attempts. Please wait a minute and try again.')
      else setError(err.response.data?.non_field_errors?.[0] || 'Wrong email or password.')
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit} noValidate>
        <div className="login-brand">{APP_TITLE}</div>
        <h1>Staff login</h1>

        {error && <div className="alert" role="alert">{error}</div>}

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={loginName}
            onChange={(e) => setLoginName(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            inputMode="email"
            autoFocus
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </label>

        <button type="submit" className="button primary block" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        <p className="center small">New here? <Link to="/signup" state={location.state}>Create an account</Link></p>
      </form>
    </div>
  )
}

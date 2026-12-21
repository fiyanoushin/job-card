import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getAuthConfig } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import { APP_TITLE } from '../constants'

export default function SignupPage() {
  const { user, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const goTo = location.state?.from?.pathname || '/'

  const [form, setForm] = useState({ name: '', email: '', password: '', signupCode: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [codeRequired, setCodeRequired] = useState(false)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // Ask the server whether sign-up needs the shop code.
  useEffect(() => {
    getAuthConfig().then((cfg) => setCodeRequired(cfg.signup_code_required)).catch(() => {})
  }, [])

  if (user) return <Navigate to={goTo} replace />

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    const missing = {}
    if (!form.name.trim()) missing.name = ['Enter your name.']
    if (!form.email.trim()) missing.email = ['Enter your email.']
    if (!form.password) missing.password = ['Choose a password.']
    if (codeRequired && !form.signupCode.trim()) missing.signup_code = ['Enter the shop code.']
    setErrors(missing)
    setMessage('')
    if (Object.keys(missing).length) return

    setBusy(true)
    try {
      await signUp(form)
      navigate(goTo, { replace: true })
    } catch (err) {
      const status = err.response?.status
      if (!err.response) setMessage('Cannot reach the server. Please try again in a moment.')
      else if (status === 429) setMessage('Too many sign-ups from this network in the last hour. Please try again later.')
      else if (status === 400) {
        setErrors(err.response.data)
        if (err.response.data.signup_code) setCodeRequired(true)
      } else setMessage('Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const fieldError = (name) => errors[name] && (
    <span className="error">{errors[name].join(' ')}</span>
  )

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={handleSubmit} noValidate>
        <div className="login-brand">{APP_TITLE}</div>
        <h1>Create your account</h1>

        {message && <div className="alert" role="alert">{message}</div>}

        <label className="field">
          <span>Name</span>
          <input value={form.name} onChange={set('name')} autoComplete="name" className={errors.name ? 'invalid' : ''} autoFocus />
          {fieldError('name')}
        </label>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={form.email}
            onChange={set('email')}
            autoComplete="email"
            autoCapitalize="none"
            inputMode="email"
            className={errors.email ? 'invalid' : ''}
          />
          {fieldError('email')}
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type={showPassword ? 'text' : 'password'}
            value={form.password}
            onChange={set('password')}
            autoComplete="new-password"
            className={errors.password ? 'invalid' : ''}
          />
          {fieldError('password') || <span className="muted small">At least 6 characters.</span>}
        </label>
        <label className="check small">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
          Show password
        </label>
        {codeRequired && (
          <label className="field">
            <span>Shop code</span>
            <input value={form.signupCode} onChange={set('signupCode')} autoComplete="off" className={errors.signup_code ? 'invalid' : ''} />
            {fieldError('signup_code') || <span className="muted small">Ask the shop owner for this code.</span>}
          </label>
        )}

        <button type="submit" className="button primary block" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
        <p className="center small">Already have an account? <Link to="/login" state={location.state}>Log in</Link></p>
      </form>
    </div>
  )
}

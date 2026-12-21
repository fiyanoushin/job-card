import { useCallback, useEffect, useMemo, useState } from 'react'
import { getMe, login, logout, register } from '../api/auth'
import { AuthContext } from './AuthContext'
import { clearToken, getToken, setToken } from './tokenStorage'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // While a saved token is being checked, don't send the user to the login page yet.
  const [checking, setChecking] = useState(() => Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return
    getMe()
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setChecking(false))
  }, [])

  // The API client fires this when the server rejects the token.
  useEffect(() => {
    const onExpired = () => setUser(null)
    window.addEventListener('auth:expired', onExpired)
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [])

  const signIn = useCallback(async (loginName, password) => {
    const { token, user: signedIn } = await login(loginName, password)
    setToken(token)
    setUser(signedIn)
  }, [])

  const signUp = useCallback(async (details) => {
    const { token, user: created } = await register(details)
    setToken(token)
    setUser(created)
  }, [])

  const signOut = useCallback(async () => {
    try {
      await logout()
    } catch {
      // Already invalid on the server: signing out locally is enough.
    }
    clearToken()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, checking, signIn, signUp, signOut }),
    [user, checking, signIn, signUp, signOut],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

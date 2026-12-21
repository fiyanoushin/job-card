import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'

/** Shows the page only to signed-in staff; others go to /login and come back after. */
export default function RequireAuth() {
  const { user, checking } = useAuth()
  const location = useLocation()

  if (checking) return <p className="muted center" style={{ padding: '3rem' }}>Loading…</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

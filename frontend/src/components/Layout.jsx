import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { APP_TITLE } from '../constants'

export default function Layout() {
  const { user, signOut } = useAuth()

  return (
    <div className="app">
      <header className="topbar no-print">
        <Link to="/" className="brand">{APP_TITLE}</Link>
        <nav>
          <NavLink to="/" end>Job cards</NavLink>
          <NavLink to="/jobcards/new" className="button primary">+ New job card</NavLink>
          <span className="user" title={user.email || user.username}>{user.name}</span>
          <button type="button" className="button ghost" onClick={signOut}>Log out</button>
        </nav>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}

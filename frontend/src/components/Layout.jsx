import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { ROLES } from '../constants'
import Icon from './Icon'
import { Avatar } from './ui'

export default function Layout() {
  const { user, logout, isAdmin } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setMenuOpen(false), [location.pathname])

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/clients', label: 'Clientes', icon: 'building' },
    { to: '/tasks', label: 'Tarefas', icon: 'tasks' },
    ...(isAdmin ? [{ to: '/users', label: 'Utilizadores', icon: 'users' }] : []),
  ]

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">N</span>
          <div>
            <strong>Nexo</strong>
            <small>Clientes e tarefas</small>
          </div>
        </div>

        <nav className="nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon name={l.icon} />
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <Avatar name={user.fullName} />
          <div className="sidebar-user-info">
            <strong>{user.fullName}</strong>
            <small>{ROLES[user.role]?.label}</small>
          </div>
          <button className="icon-btn" onClick={logout} title="Terminar sessão" aria-label="Terminar sessão">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}

      <div className="main">
        <header className="mobile-bar">
          <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Abrir menu">
            <Icon name="menu" />
          </button>
          <strong>Nexo</strong>
          <Avatar name={user.fullName} size="sm" />
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

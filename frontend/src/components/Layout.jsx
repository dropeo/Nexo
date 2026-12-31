import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { ROLES } from '../constants'
import Icon from './Icon'
import { Avatar, Spinner } from './ui'
import LangSwitch from './LangSwitch'
import { tr } from '../i18n'

export default function Layout() {
  const { user, logout, isAdmin } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setMenuOpen(false), [location.pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { to: '/clients', label: tr('Clientes', 'Clients'), icon: 'building' },
    { to: '/tasks', label: tr('Tarefas', 'Tasks'), icon: 'tasks' },
    ...(isAdmin ? [{ to: '/users', label: tr('Usuários', 'Users'), icon: 'users' }] : []),
  ]

  return (
    <div className="app-shell">
      <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.getElementById('content')?.focus() }}>{tr('Saltar para o conteúdo', 'Skip to the content')}</a>
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <span className="brand-mark">N</span>
          <div>
            <strong>Nexo</strong>
            <small>{tr('Clientes e tarefas', 'Clients and tasks')}</small>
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

        <LangSwitch className="sidebar-lang" />

        <div className="sidebar-user">
          <Avatar name={user.fullName} />
          <div className="sidebar-user-info">
            <strong>{user.fullName}</strong>
            <small>{ROLES[user.role]?.label}</small>
          </div>
          <button className="icon-btn" onClick={logout} title={tr('Terminar sessão', 'Sign out')} aria-label={tr('Terminar sessão', 'Sign out')}>
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}

      <div className="main">
        <header className="mobile-bar">
          <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label={tr('Abrir menu', 'Open menu')} aria-expanded={menuOpen}>
            <Icon name="menu" />
          </button>
          <strong>Nexo</strong>
          <LangSwitch />
          <Avatar name={user.fullName} size="sm" />
        </header>
        <main className="content" id="content" tabIndex={-1}>
          <Suspense fallback={<Spinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

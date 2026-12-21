import { lazy, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth'
import { ToastProvider } from './components/Toast'
import Layout from './components/Layout'
import { Spinner } from './components/ui'
import LoginPage from './pages/LoginPage'
import { tr, useLang } from './i18n'

// Páginas internas carregadas sob demanda: o login abre sem baixá-las
const loadDashboard = () => import('./pages/DashboardPage')
const DashboardPage = lazy(loadDashboard)
const ClientsPage = lazy(() => import('./pages/ClientsPage'))
const TasksPage = lazy(() => import('./pages/TasksPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))

function AppRoutes() {
  const { user, ready, isAdmin } = useAuth()

  // Com o login já desenhado, adianta o download do dashboard para ele abrir logo a seguir
  useEffect(() => {
    if (!ready || user) return
    const id = setTimeout(() => { loadDashboard().catch(() => {}) }, 1500)
    return () => clearTimeout(id)
  }, [ready, user])

  if (!ready) return <div className="fullscreen-center"><Spinner /></div>

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/tasks" element={<TasksPage />} />
        {isAdmin && <Route path="/users" element={<UsersPage />} />}
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default function App() {
  const lang = useLang()
  useEffect(() => { document.title = tr('Nexo · Clientes e tarefas', 'Nexo · Clients and tasks') }, [lang])
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

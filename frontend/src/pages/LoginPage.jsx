import { useState } from 'react'
import { useAuth } from '../auth'
import { errorMessage } from '../api'
import Icon from '../components/Icon'
import { Field } from '../components/ui'

const DEMO_ACCOUNTS = [
  { email: 'admin@example.com', role: 'Administrador', note: 'Acesso total, incluindo utilizadores' },
  { email: 'manager@example.com', role: 'Gestor', note: 'Pode eliminar clientes' },
  { email: 'user@example.com', role: 'Colaborador', note: 'Gere clientes e tarefas' },
]
const DEMO_PASSWORD = 'password123'

export default function LoginPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const run = async (action) => {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível entrar'))
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    run(() => mode === 'login'
      ? login(form.email, form.password)
      : register(form.fullName, form.email, form.password))
  }

  const switchMode = (next) => {
    setMode(next)
    setError('')
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="brand brand-lg">
          <span className="brand-mark">N</span>
          <div>
            <strong>Nexo</strong>
            <small>Gestão de clientes e tarefas</small>
          </div>
        </div>
        <h1>Clientes, tarefas e equipa num só lugar.</h1>
        <p>Plataforma full stack com Spring Boot, PostgreSQL e React, com autenticação JWT e controlo de acesso por perfil.</p>
        <ul className="hero-features">
          <li><Icon name="building" /> Gestão completa de clientes</li>
          <li><Icon name="board" /> Quadro de tarefas com arrastar e largar</li>
          <li><Icon name="trend" /> Dashboard com indicadores em tempo real</li>
          <li><Icon name="users" /> Perfis de Administrador, Gestor e Colaborador</li>
        </ul>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="segmented">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')} type="button">
              Entrar
            </button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')} type="button">
              Criar conta
            </button>
          </div>

          <form onSubmit={submit} className="form">
            {mode === 'register' && (
              <Field label="Nome completo" required>
                <input value={form.fullName} onChange={set('fullName')} required autoComplete="name" />
              </Field>
            )}
            <Field label="Email" required>
              <input type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
            </Field>
            <Field label="Senha" required hint={mode === 'register' ? 'Mínimo de 8 caracteres' : undefined}>
              <input
                type="password"
                value={form.password}
                onChange={set('password')}
                required
                minLength={mode === 'register' ? 8 : undefined}
                maxLength={72}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </Field>

            {error && <div className="alert alert-error"><Icon name="alert" />{error}</div>}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
            </button>
          </form>

          <div className="demo-box">
            <p className="demo-title">Contas de demonstração <span>senha: {DEMO_PASSWORD}</span></p>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="demo-account"
                disabled={busy}
                onClick={() => run(() => login(acc.email, DEMO_PASSWORD))}
              >
                <div>
                  <strong>{acc.role}</strong>
                  <small>{acc.email}</small>
                </div>
                <span className="demo-note">{acc.note}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

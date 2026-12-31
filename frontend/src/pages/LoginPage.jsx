import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth'
import { errorMessage } from '../api'
import Icon from '../components/Icon'
import { Field } from '../components/ui'
import { tilt } from '../tilt'
import LangSwitch from '../components/LangSwitch'
import { tr } from '../i18n'

const DEMO_ACCOUNTS = [
  { email: 'admin@example.com', role: ['Administrador', 'Administrator'], note: ['Acesso total, incluindo usuários', 'Full access, including users'] },
  { email: 'manager@example.com', role: ['Gestor', 'Manager'], note: ['Pode excluir clientes', 'Can delete clients'] },
  { email: 'user@example.com', role: ['Colaborador', 'Team member'], note: ['Gere clientes e tarefas', 'Manages clients and tasks'] },
]
const DEMO_PASSWORD = 'password123'

export default function LoginPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [visible, setVisible] = useState(false)
  const panels = useRef(null)
  useEffect(() => tilt(panels.current, 9), [])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const run = async (action) => {
    setError('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err, tr('Não foi possível entrar', 'Could not sign in')))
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
            <small>{tr('Gestão de clientes e tarefas', 'Client and task management')}</small>
          </div>
        </div>
        <h1>{tr('Clientes, tarefas e equipe num só lugar.', 'Clients, tasks and team in one place.')}</h1>
        <p>{tr('Organize clientes, distribua tarefas e acompanhe o andamento da equipe, cada pessoa com o acesso certo.', 'Organise clients, hand out tasks and follow the team’s progress, each person with the right access.')}</p>
        <ul className="hero-features">
          <li><Icon name="building" /> {tr('Gestão completa de clientes', 'Full client management')}</li>
          <li><Icon name="board" /> {tr('Quadro de tarefas com arrastar e largar', 'Drag-and-drop task board')}</li>
          <li><Icon name="trend" /> {tr('Dashboard com indicadores em tempo real', 'Real-time dashboard')}</li>
          <li><Icon name="users" /> {tr('Perfis de Administrador, Gestor e Colaborador', 'Administrator, Manager and Team member roles')}</li>
        </ul>
        {/* Painéis do produto em camadas 3D: gráfico, quadro de tarefas e equipe */}
        <div className="hero-art" aria-hidden="true">
          <div className="panels" ref={panels}>
            <div className="iso">
              <div className="pnl pnl-chart">
                <svg viewBox="0 0 200 70" preserveAspectRatio="none"><path d="M0 60 L25 52 L50 55 L75 40 L100 44 L125 28 L150 32 L175 16 L200 10" /></svg>
                <div className="bars">{[40, 65, 50, 80, 58, 92].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
              </div>
              <div className="pnl pnl-board">
                {[3, 2, 1].map((n, c) => <div key={c} className="col">{Array.from({ length: n }, (_, i) => <i key={i} />)}</div>)}
              </div>
              <div className="pnl pnl-team">
                <div className="avatars">{[0, 1, 2].map((i) => <i key={i} />)}</div>
                <div className="progress"><i /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <LangSwitch className="login-lang" />
        <div className="login-card">
          <div className="segmented">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')} type="button">
              {tr('Entrar', 'Sign in')}
            </button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')} type="button">
              {tr('Criar conta', 'Create account')}
            </button>
          </div>

          <form onSubmit={submit} className="form">
            {mode === 'register' && (
              <Field label={tr('Nome completo', 'Full name')} required>
                <input value={form.fullName} onChange={set('fullName')} required autoComplete="name" />
              </Field>
            )}
            <Field label="Email" required>
              <input type="email" name="email" value={form.email} onChange={set('email')} required autoComplete="email" />
            </Field>
            <Field label={tr('Senha', 'Password')} required hint={mode === 'register' ? tr('Mínimo de 8 caracteres', 'At least 8 characters') : undefined}>
              <span className="password-box">
              <input
                type={visible ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={set('password')}
                required
                minLength={mode === 'register' ? 8 : undefined}
                maxLength={72}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button type="button" className="link" aria-pressed={visible} onClick={() => setVisible(!visible)}>{visible ? tr('Ocultar', 'Hide') : tr('Mostrar', 'Show')}</button>
              </span>
            </Field>

            {error && <div className="alert alert-error" role="alert"><Icon name="alert" />{error}</div>}

            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? tr('Aguarde…', 'Please wait…') : mode === 'login' ? tr('Entrar', 'Sign in') : tr('Criar conta', 'Create account')}
            </button>
          </form>

          <div className="demo-box">
            <p className="demo-title">{tr('Contas de demonstração', 'Demo accounts')} <span>{tr('senha', 'password')}: {DEMO_PASSWORD}</span></p>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="demo-account"
                disabled={busy}
                onClick={() => run(() => login(acc.email, DEMO_PASSWORD))}
              >
                <div>
                  <strong>{tr(...acc.role)}</strong>
                  <small>{acc.email}</small>
                </div>
                <span className="demo-note">{tr(...acc.note)}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

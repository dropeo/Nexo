import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth'
import { errorMessage } from '../api'
import Icon from '../components/Icon'
import { Field } from '../components/ui'
import { tilt } from '../tilt'

const DEMO_ACCOUNTS = [
  { email: 'admin@example.com', role: 'Administrador', note: 'Acesso total, incluindo usuários' },
  { email: 'manager@example.com', role: 'Gestor', note: 'Pode excluir clientes' },
  { email: 'user@example.com', role: 'Colaborador', note: 'Gere clientes e tarefas' },
]
const DEMO_PASSWORD = 'password123'

export default function LoginPage() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const panels = useRef(null)
  useEffect(() => tilt(panels.current, 9), [])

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
        <h1>Clientes, tarefas e equipe num só lugar.</h1>
        <p>Organize clientes, distribua tarefas e acompanhe o andamento da equipe, cada pessoa com o acesso certo.</p>
        <ul className="hero-features">
          <li><Icon name="building" /> Gestão completa de clientes</li>
          <li><Icon name="board" /> Quadro de tarefas com arrastar e largar</li>
          <li><Icon name="trend" /> Dashboard com indicadores em tempo real</li>
          <li><Icon name="users" /> Perfis de Administrador, Gestor e Colaborador</li>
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

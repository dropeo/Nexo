import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api'
import { useAuth } from '../auth'
import { PRIORITIES, STATUSES, dueLabel, isActive, isOverdue } from '../constants'
import Icon from '../components/Icon'
import { td, tr, useLang } from '../i18n'
import { Avatar, PageHeader, PriorityBadge } from '../components/ui'

function StatCard({ icon, label, value, detail, tone = 'primary' }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <span className="stat-icon"><Icon name={icon} /></span>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {detail && <p className="stat-detail">{detail}</p>}
      </div>
    </div>
  )
}

function BarList({ rows, total }) {
  return (
    <ul className="bar-list">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="bar-row">
            <span>{r.label}</span>
            <strong>{r.value}</strong>
          </div>
          <div className="bar-track">
            <div className={`bar-fill fill-${r.tone}`} style={{ width: `${total ? (r.value / total) * 100 : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const lang = useLang()
  const [clients, setClients] = useState([])
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/clients'), api.get('/tasks')])
      .then(([c, t]) => {
        setClients(c.data)
        setTasks(t.data)
      })
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  const stats = useMemo(() => {
    const active = tasks.filter(isActive)
    const overdue = tasks.filter(isOverdue)
    const completed = tasks.filter((t) => t.status === 'COMPLETED').length
    const relevant = tasks.filter((t) => t.status !== 'CANCELLED').length
    const byStatus = Object.entries(STATUSES).map(([key, s]) => ({
      key, label: s.label, tone: s.tone, value: tasks.filter((t) => t.status === key).length,
    }))
    const byPriority = Object.entries(PRIORITIES).reverse().map(([key, p]) => ({
      key, label: p.label, tone: p.tone, value: active.filter((t) => t.priority === key).length,
    }))
    const upcoming = active
      .filter((t) => t.dueDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6)
    const mine = active.filter((t) => t.ownerId === user.id)
    const topClients = [...clients].sort((a, b) => b.taskCount - a.taskCount).slice(0, 5)
    return {
      active, overdue, byStatus, byPriority, upcoming, mine, topClients,
      completionRate: relevant ? Math.round((completed / relevant) * 100) : 0,
    }
  }, [tasks, clients, user.id, lang]) // eslint-disable-line react-hooks/exhaustive-deps -- os nomes dos estados mudam com o idioma

  if (loading) {
    return (
      <div role="status" aria-label={tr('Carregando', 'Loading')}>
        <div className="skeleton skeleton-title" />
        <div className="stats-grid">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton skeleton-stat" />)}</div>
        <div className="dashboard-grid">{[0, 1].map((i) => <div key={i} className="skeleton skeleton-panel" />)}</div>
      </div>
    )
  }

  const firstName = user.fullName.split(' ')[0]

  return (
    <>
      <PageHeader title={tr(`Olá, ${firstName}`, `Hello, ${firstName}`)} subtitle={tr('Resumo da atividade da sua organização.', 'Summary of your organisation’s activity.')} />

      {error && <div className="alert alert-error" role="alert"><Icon name="alert" />{error}</div>}

      <div className="stats-grid">
        <StatCard icon="building" label={tr('Clientes', 'Clients')} value={clients.length} detail={tr('registrados', 'registered')} />
        <StatCard icon="clock" label={tr('Tarefas ativas', 'Active tasks')} value={stats.active.length} detail={tr(`${stats.mine.length} atribuídas a si`, `${stats.mine.length} assigned to you`)} tone="info" />
        <StatCard icon="alert" label={tr('Em atraso', 'Overdue')} value={stats.overdue.length} detail={tr('prazo ultrapassado', 'past due date')} tone={stats.overdue.length ? 'danger' : 'success'} />
        <StatCard icon="trend" label={tr('Taxa de conclusão', 'Completion rate')} value={`${stats.completionRate}%`} detail={tr('excluindo canceladas', 'excluding cancelled')} tone="success" />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Próximos prazos', 'Upcoming deadlines')}</h2>
            <Link to="/tasks" className="link">{tr('Ver todas', 'See all')}</Link>
          </div>
          {stats.upcoming.length === 0 ? (
            <p className="muted">{tr('Sem tarefas ativas com prazo.', 'No active tasks with a due date.')}</p>
          ) : (
            <ul className="deadline-list">
              {stats.upcoming.map((t) => (
                <li key={t.id} className={isOverdue(t) ? 'overdue' : ''}>
                  <div className="deadline-main">
                    <strong>{td(t.title)}</strong>
                    <small>{t.clientName} · {t.ownerName}</small>
                  </div>
                  <PriorityBadge priority={t.priority} />
                  <span className="deadline-date"><Icon name="calendar" size={14} />{dueLabel(t.dueDate)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-header"><h2>{tr('Tarefas por estado', 'Tasks by status')}</h2></div>
          <div className="stack-bar" aria-hidden="true">
            {stats.byStatus.filter((r) => r.value).map((r) => <span key={r.key} className={`fill-${r.tone}`} style={{ flexGrow: r.value }} />)}
          </div>
          <BarList rows={stats.byStatus} total={tasks.length} />
        </section>

        <section className="panel">
          <div className="panel-header"><h2>{tr('Tarefas ativas por prioridade', 'Active tasks by priority')}</h2></div>
          <BarList rows={stats.byPriority} total={stats.active.length} />
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Clientes com mais tarefas', 'Clients with most tasks')}</h2>
            <Link to="/clients" className="link">{tr('Ver clientes', 'See clients')}</Link>
          </div>
          {stats.topClients.length === 0 ? (
            <p className="muted">{tr('Ainda não há clientes.', 'No clients yet.')}</p>
          ) : (
            <ul className="client-rank">
              {stats.topClients.map((c) => (
                <li key={c.id}>
                  <Avatar name={c.name} size="sm" />
                  <div>
                    <strong>{c.name}</strong>
                    <small>{c.city || '—'}</small>
                  </div>
                  <span className="count-pill">{c.taskCount}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

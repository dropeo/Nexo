import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api'
import { useAuth } from '../auth'
import { PRIORITIES, STATUSES, dueLabel, isActive, isOverdue } from '../constants'
import Icon from '../components/Icon'
import { Avatar, PageHeader, PriorityBadge, Spinner } from '../components/ui'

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
  }, [tasks, clients, user.id])

  if (loading) return <Spinner />

  const firstName = user.fullName.split(' ')[0]

  return (
    <>
      <PageHeader title={`Olá, ${firstName}`} subtitle="Resumo da atividade da sua organização." />

      {error && <div className="alert alert-error"><Icon name="alert" />{error}</div>}

      <div className="stats-grid">
        <StatCard icon="building" label="Clientes" value={clients.length} detail="registrados" />
        <StatCard icon="clock" label="Tarefas ativas" value={stats.active.length} detail={`${stats.mine.length} atribuídas a si`} tone="info" />
        <StatCard icon="alert" label="Em atraso" value={stats.overdue.length} detail="prazo ultrapassado" tone={stats.overdue.length ? 'danger' : 'success'} />
        <StatCard icon="trend" label="Taxa de conclusão" value={`${stats.completionRate}%`} detail="excluindo canceladas" tone="success" />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>Próximos prazos</h2>
            <Link to="/tasks" className="link">Ver todas</Link>
          </div>
          {stats.upcoming.length === 0 ? (
            <p className="muted">Sem tarefas ativas com prazo.</p>
          ) : (
            <ul className="deadline-list">
              {stats.upcoming.map((t) => (
                <li key={t.id} className={isOverdue(t) ? 'overdue' : ''}>
                  <div className="deadline-main">
                    <strong>{t.title}</strong>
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
          <div className="panel-header"><h2>Tarefas por estado</h2></div>
          <BarList rows={stats.byStatus} total={tasks.length} />
        </section>

        <section className="panel">
          <div className="panel-header"><h2>Tarefas ativas por prioridade</h2></div>
          <BarList rows={stats.byPriority} total={stats.active.length} />
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Clientes com mais tarefas</h2>
            <Link to="/clients" className="link">Ver clientes</Link>
          </div>
          {stats.topClients.length === 0 ? (
            <p className="muted">Ainda não há clientes.</p>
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

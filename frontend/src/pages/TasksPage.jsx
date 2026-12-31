import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../api'
import { useAuth } from '../auth'
import { PRIORITIES, STATUSES, dueLabel, formatDate, isActive, isOverdue } from '../constants'
import { useToast } from '../components/Toast'
import Modal, { ConfirmDialog } from '../components/Modal'
import Icon from '../components/Icon'
import { td, tr, useLang } from '../i18n'
import { read, write } from '../storage'
import { Avatar, EmptyState, Field, PageHeader, PriorityBadge, Spinner } from '../components/ui'

function TaskForm({ task, clients, users, currentUserId, onClose, onSaved, onDelete }) {
  const toast = useToast()
  const [form, setForm] = useState(() => ({
    title: task?.title ?? '',
    description: task?.description ?? '',
    status: task?.status ?? 'PENDING',
    priority: task?.priority ?? 'MEDIUM',
    dueDate: task?.dueDate ?? '',
    clientId: task?.clientId ?? (clients.length === 1 ? clients[0].id : ''),
    ownerId: task?.ownerId ?? currentUserId,
  }))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    setError('')
    const payload = {
      ...form,
      dueDate: form.dueDate || null,
      clientId: form.clientId ? Number(form.clientId) : null,
      ownerId: form.ownerId ? Number(form.ownerId) : null,
    }
    try {
      const { data } = task
        ? await api.put(`/tasks/${task.id}`, payload)
        : await api.post('/tasks', payload)
      toast.success(task ? tr('Tarefa atualizada', 'Task updated') : tr('Tarefa criada', 'Task created'))
      onSaved(data)
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={task ? tr('Editar tarefa', 'Edit task') : tr('Nova tarefa', 'New task')}
      onClose={onClose}
      size="lg"
      footer={
        <>
          {task && onDelete && (
            <button className="btn btn-ghost danger push-left" type="button" onClick={() => onDelete(task)}>
              <Icon name="trash" /> {tr('Excluir', 'Delete')}
            </button>
          )}
          <button className="btn btn-ghost" onClick={onClose} type="button">{tr('Cancelar', 'Cancel')}</button>
          <button className="btn btn-primary" form="task-form" disabled={busy}>
            {busy ? tr('Salvando…', 'Saving…') : tr('Salvar', 'Save')}
          </button>
        </>
      }
    >
      <form id="task-form" className="form" onSubmit={submit}>
        {error && <div className="alert alert-error" role="alert"><Icon name="alert" />{error}</div>}
        <Field label={tr('Título', 'Title')} required error={errors.title}>
          <input value={form.title} onChange={set('title')} required maxLength={200} autoFocus />
        </Field>
        <Field label={tr('Descrição', 'Description')} error={errors.description}>
          <textarea rows={4} value={form.description} onChange={set('description')} />
        </Field>
        <div className="form-grid">
          <Field label={tr('Cliente', 'Client')} required error={errors.clientId}>
            <select value={form.clientId} onChange={set('clientId')} required>
              <option value="" disabled>{tr('Selecione um cliente', 'Select a client')}</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label={tr('Responsável', 'Assignee')} error={errors.ownerId}>
            <select value={form.ownerId} onChange={set('ownerId')}>
              {users.filter((u) => u.active || u.id === Number(form.ownerId)).map((u) => (
                <option key={u.id} value={u.id}>{u.fullName}{u.id === currentUserId ? tr(' (eu)', ' (me)') : ''}</option>
              ))}
            </select>
          </Field>
          <Field label={tr('Estado', 'Status')}>
            <select value={form.status} onChange={set('status')}>
              {Object.entries(STATUSES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </Field>
          <Field label={tr('Prioridade', 'Priority')}>
            <select value={form.priority} onChange={set('priority')}>
              {Object.entries(PRIORITIES).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
            </select>
          </Field>
          <Field label={tr('Prazo', 'Due date')} error={errors.dueDate}>
            <input type="date" value={form.dueDate} onChange={set('dueDate')} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}

function TaskCard({ task, onOpen, onChangeStatus, onDragStart }) {
  const overdue = isOverdue(task)
  const statusObj = STATUSES[task.status]
  const nextStatus = task.status === 'PENDING' ? 'IN_PROGRESS' : task.status === 'IN_PROGRESS' ? 'COMPLETED' : 'PENDING'

  return (
    <article
      className={`task-card ${overdue ? 'overdue' : ''}`}
      draggable
      onDragStart={(e) => onDragStart(e, task)}
      onClick={() => onOpen(task)}
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen(task)}
    >
      <div className="task-card-top">
        <PriorityBadge priority={task.priority} />
        <button
          className={`status-btn tone-${statusObj.tone}`}
          onClick={(e) => { e.stopPropagation(); onChangeStatus(task, nextStatus) }}
          title={tr(`Mudar para ${STATUSES[nextStatus].label}`, `Move to ${STATUSES[nextStatus].label}`)}
          type="button"
        >
          {statusObj.label}
        </button>
      </div>
      <h3>{td(task.title)}</h3>
      {task.description && <p className="task-desc">{td(task.description)}</p>}
      <div className="task-card-bottom">
        <span className="task-client"><Icon name="building" size={13} /><span>{task.clientName}</span></span>
        {!isActive(task) ? (
          <span className="task-due"><Icon name="check" size={13} />{tr('Fechada', 'Closed')}</span>
        ) : task.dueDate && (
          <span className={`task-due ${overdue ? 'is-overdue' : ''}`}>
            <Icon name={overdue ? 'alert' : 'calendar'} size={13} />
            {dueLabel(task.dueDate)}
          </span>
        )}
        <Avatar name={task.ownerName} size="xs" />
      </div>
    </article>
  )
}

export default function TasksPage() {
  const { user } = useAuth()
  const lang = useLang()
  const toast = useToast()
  const [tasks, setTasks] = useState([])
  const [clients, setClients] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState(() => read('localStorage', 'nexo_task_view') || 'board')
  const [filters, setFilters] = useState({ q: '', clientId: '', priority: '', owner: '' })
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [dragOver, setDragOver] = useState(null)

  useEffect(() => {
    Promise.all([api.get('/tasks'), api.get('/clients'), api.get('/users')])
      .then(([t, c, u]) => {
        setTasks(t.data)
        setClients(c.data)
        setUsers(u.data)
      })
      .catch((err) => toast.error(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [toast])

  const changeView = (v) => {
    setView(v)
    write('localStorage', 'nexo_task_view', v)
  }

  const setFilter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value })
  const hasFilters = Object.values(filters).some(Boolean)

  // Pesquisa o texto que está no ecrã: em inglês, os títulos da demonstração aparecem traduzidos
  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase()
    return tasks.filter((t) =>
      (!q || [td(t.title), td(t.description), t.clientName].some((v) => v?.toLowerCase().includes(q))) &&
      (!filters.clientId || t.clientId === Number(filters.clientId)) &&
      (!filters.priority || t.priority === filters.priority) &&
      (!filters.owner || t.ownerId === Number(filters.owner)))
  }, [tasks, filters, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  const upsert = (saved) => {
    setTasks((list) => list.some((t) => t.id === saved.id)
      ? list.map((t) => (t.id === saved.id ? saved : t))
      : [saved, ...list])
  }

  const changeStatus = async (task, status) => {
    if (task.status === status) return
    const previous = task.status
    upsert({ ...task, status })
    try {
      const { data } = await api.patch(`/tasks/${task.id}/status`, { status })
      upsert(data)
      toast.success(tr(`"${td(task.title)}" movida para ${STATUSES[status].label}`, `"${td(task.title)}" moved to ${STATUSES[status].label}`))
    } catch (err) {
      upsert({ ...task, status: previous })
      toast.error(errorMessage(err))
    }
  }

  const onDragStart = (e, task) => {
    e.dataTransfer.setData('text/plain', String(task.id))
    e.dataTransfer.effectAllowed = 'move'
  }

  const onDrop = (e, status) => {
    e.preventDefault()
    setDragOver(null)
    const task = tasks.find((t) => t.id === Number(e.dataTransfer.getData('text/plain')))
    if (task) changeStatus(task, status)
  }

  const remove = async () => {
    try {
      await api.delete(`/tasks/${deleting.id}`)
      setTasks((list) => list.filter((t) => t.id !== deleting.id))
      toast.success(tr('Tarefa excluída', 'Task deleted'))
      setDeleting(null)
      setEditing(null)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const openNew = () => {
    if (clients.length === 0) {
      toast.error(tr('Crie primeiro um cliente para poder adicionar tarefas', 'Create a client first to add tasks'))
      return
    }
    setEditing({})
  }

  if (loading) return <Spinner />

  return (
    <>
      <PageHeader title={tr('Tarefas', 'Tasks')} subtitle={tr(`${tasks.length} tarefas · arraste os cartões para mudar o estado`, `${tasks.length} tasks · drag the cards to change status`)}>
        <div className="view-toggle" role="group" aria-label={tr('Vista', 'View')}>
          <button className={view === 'board' ? 'active' : ''} aria-pressed={view === 'board'} aria-label={tr('Quadro', 'Board')} onClick={() => changeView('board')} title={tr('Quadro', 'Board')}>
            <Icon name="board" />
          </button>
          <button className={view === 'list' ? 'active' : ''} aria-pressed={view === 'list'} aria-label={tr('Lista', 'List')} onClick={() => changeView('list')} title={tr('Lista', 'List')}>
            <Icon name="list" />
          </button>
        </div>
        <button className="btn btn-primary" onClick={openNew}>
          <Icon name="plus" /> {tr('Nova tarefa', 'New task')}
        </button>
      </PageHeader>

      <div className="toolbar">
        <div className="search">
          <Icon name="search" />
          <input type="search" aria-label={tr('Pesquisar tarefas', 'Search tasks')} placeholder={tr('Pesquisar tarefas…', 'Search tasks…')} value={filters.q} onChange={setFilter('q')} />
        </div>
        <select value={filters.clientId} onChange={setFilter('clientId')} aria-label={tr('Filtrar por cliente', 'Filter by client')}>
          <option value="">{tr('Todos os clientes', 'All clients')}</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filters.priority} onChange={setFilter('priority')} aria-label={tr('Filtrar por prioridade', 'Filter by priority')}>
          <option value="">{tr('Todas as prioridades', 'All priorities')}</option>
          {Object.entries(PRIORITIES).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
        </select>
        <select value={filters.owner} onChange={setFilter('owner')} aria-label={tr('Filtrar por responsável', 'Filter by assignee')}>
          <option value="">{tr('Todos os responsáveis', 'All assignees')}</option>
          <option value={user.id}>{tr('As minhas tarefas', 'My tasks')}</option>
          {users.filter((u) => u.id !== user.id).map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
        </select>
        {hasFilters && (
          <button className="btn btn-ghost" onClick={() => setFilters({ q: '', clientId: '', priority: '', owner: '' })}>
            {tr('Limpar filtros', 'Clear filters')}
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          title={tr('Ainda não há tarefas', 'No tasks yet')}
          text={clients.length ? tr('Crie a primeira tarefa e atribua-a a um cliente.', 'Create the first task and assign it to a client.') : tr('Comece por criar um cliente.', 'Start by creating a client.')}
          action={clients.length
            ? <button className="btn btn-primary" onClick={openNew}><Icon name="plus" /> {tr('Nova tarefa', 'New task')}</button>
            : <Link className="btn btn-primary" to="/clients">{tr('Ir para clientes', 'Go to clients')}</Link>}
        />
      ) : view === 'board' ? (
        <div className="board">
          {Object.entries(STATUSES).map(([status, s]) => {
            const column = filtered.filter((t) => t.status === status)
            return (
              <section
                key={status}
                className={`board-column tone-${s.tone} ${dragOver === status ? 'drag-over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(status) }}
                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDragOver(null)}
                onDrop={(e) => onDrop(e, status)}
              >
                <header className="board-column-header">
                  <span className={`dot dot-${s.tone}`} />
                  <h2>{s.label}</h2>
                  <span className="count-pill">{column.length}</span>
                </header>
                <div className="board-column-body">
                  {column.map((t) => (
                    <TaskCard key={t.id} task={t} onOpen={setEditing} onChangeStatus={changeStatus} onDragStart={onDragStart} />
                  ))}
                  {column.length === 0 && <p className="board-empty">{tr('Sem tarefas', 'No tasks')}</p>}
                </div>
              </section>
            )
          })}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title={tr('Nenhuma tarefa encontrada', 'No tasks found')} text={tr('Ajuste os filtros para ver mais resultados.', 'Adjust the filters to see more results.')} />
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>{tr('Tarefa', 'Task')}</th>
                <th>{tr('Cliente', 'Client')}</th>
                <th>{tr('Responsável', 'Assignee')}</th>
                <th>{tr('Prioridade', 'Priority')}</th>
                <th>{tr('Prazo', 'Due date')}</th>
                <th>{tr('Estado', 'Status')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => (
                <tr key={t.id} className="clickable" onClick={() => setEditing(t)}>
                  <td><strong>{td(t.title)}</strong></td>
                  <td>{t.clientName}</td>
                  <td>
                    <div className="cell-entity">
                      <Avatar name={t.ownerName} size="xs" />
                      <span>{t.ownerName}</span>
                    </div>
                  </td>
                  <td><PriorityBadge priority={t.priority} /></td>
                  <td className={isOverdue(t) ? 'text-danger' : ''}>{formatDate(t.dueDate)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select
                      className={`status-select tone-${STATUSES[t.status].tone}`}
                      value={t.status}
                      onChange={(e) => changeStatus(t, e.target.value)}
                      aria-label={tr('Alterar estado', 'Change status')}
                    >
                      {Object.entries(STATUSES).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <TaskForm
          task={editing.id ? editing : null}
          clients={clients}
          users={users}
          currentUserId={user.id}
          onClose={() => setEditing(null)}
          onSaved={(saved) => { upsert(saved); setEditing(null) }}
          onDelete={user.role !== 'USER' || editing.ownerId === user.id ? setDeleting : null}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={tr('Excluir tarefa', 'Delete task')}
          message={tr(`"${td(deleting.title)}" será excluída permanentemente.`, `"${td(deleting.title)}" will be permanently deleted.`)}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}

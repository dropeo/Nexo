import { useEffect, useState } from 'react'
import api, { errorMessage, fieldErrors } from '../api'
import { useAuth } from '../auth'
import { ROLES, formatDate } from '../constants'
import { useToast } from '../components/Toast'
import Modal, { ConfirmDialog } from '../components/Modal'
import Icon from '../components/Icon'
import { Avatar, Badge, Field, PageHeader, RoleBadge, Spinner } from '../components/ui'

function UserForm({ user, isSelf, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    role: user?.role ?? 'USER',
    active: user?.active ?? true,
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    setError('')
    const payload = { ...form, password: form.password || null }
    try {
      const { data } = user
        ? await api.put(`/users/${user.id}`, payload)
        : await api.post('/users', payload)
      toast.success(user ? 'Utilizador atualizado' : 'Utilizador criado')
      onSaved(data)
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={user ? 'Editar utilizador' : 'Novo utilizador'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} type="button">Cancelar</button>
          <button className="btn btn-primary" form="user-form" disabled={busy}>
            {busy ? 'A guardar…' : 'Guardar'}
          </button>
        </>
      }
    >
      <form id="user-form" className="form" onSubmit={submit}>
        {error && <div className="alert alert-error"><Icon name="alert" />{error}</div>}
        <div className="form-grid">
          <Field label="Nome completo" required error={errors.fullName}>
            <input value={form.fullName} onChange={set('fullName')} required autoFocus />
          </Field>
          <Field label="Email" required error={errors.email}>
            <input type="email" value={form.email} onChange={set('email')} required disabled={isSelf} />
          </Field>
          <Field label="Perfil" required error={errors.role}>
            <select value={form.role} onChange={set('role')} disabled={isSelf}>
              {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}
            </select>
          </Field>
          <Field
            label={user ? 'Nova senha' : 'Senha'}
            required={!user}
            error={errors.password}
            hint={user ? 'Deixe em branco para manter a atual' : 'Mínimo de 8 caracteres'}
          >
            <input
              type="password"
              value={form.password}
              onChange={set('password')}
              required={!user}
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
            />
          </Field>
        </div>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.active}
            disabled={isSelf}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          />
          Conta ativa
        </label>
      </form>
    </Modal>
  )
}

export default function UsersPage() {
  const { user: me } = useAuth()
  const toast = useToast()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    api.get('/users')
      .then(({ data }) => setUsers(data))
      .catch((err) => toast.error(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [toast])

  const onSaved = (saved) => {
    setUsers((list) => {
      const next = list.some((u) => u.id === saved.id)
        ? list.map((u) => (u.id === saved.id ? saved : u))
        : [...list, saved]
      return next.sort((a, b) => a.fullName.localeCompare(b.fullName))
    })
    setEditing(null)
  }

  const remove = async () => {
    try {
      await api.delete(`/users/${deleting.id}`)
      setUsers((list) => list.filter((u) => u.id !== deleting.id))
      toast.success('Utilizador eliminado')
      setDeleting(null)
    } catch (err) {
      toast.error(errorMessage(err))
      setDeleting(null)
    }
  }

  return (
    <>
      <PageHeader title="Utilizadores" subtitle="Gira quem tem acesso à plataforma e com que perfil.">
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          <Icon name="plus" /> Novo utilizador
        </button>
      </PageHeader>

      {loading ? (
        <Spinner />
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>Utilizador</th>
                <th>Perfil</th>
                <th>Estado</th>
                <th>Criado em</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="cell-entity">
                      <Avatar name={u.fullName} size="sm" />
                      <div>
                        <strong>{u.fullName}{u.id === me.id && <span className="you-tag">você</span>}</strong>
                        <small>{u.email}</small>
                      </div>
                    </div>
                  </td>
                  <td><RoleBadge role={u.role} /></td>
                  <td>{u.active ? <Badge tone="success">Ativo</Badge> : <Badge tone="muted">Inativo</Badge>}</td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td className="row-actions">
                    <button className="icon-btn" onClick={() => setEditing(u)} title="Editar" aria-label={`Editar ${u.fullName}`}>
                      <Icon name="edit" />
                    </button>
                    {u.id !== me.id && (
                      <button className="icon-btn danger" onClick={() => setDeleting(u)} title="Eliminar" aria-label={`Eliminar ${u.fullName}`}>
                        <Icon name="trash" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <UserForm
          user={editing.id ? editing : null}
          isSelf={editing.id === me.id}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Eliminar utilizador"
          message={`A conta de ${deleting.fullName} será eliminada permanentemente.`}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}

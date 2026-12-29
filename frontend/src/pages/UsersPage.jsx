import { useEffect, useState } from 'react'
import api, { errorMessage, fieldErrors } from '../api'
import { useAuth } from '../auth'
import { ROLES, formatDate } from '../constants'
import { useToast } from '../components/Toast'
import Modal, { ConfirmDialog } from '../components/Modal'
import Icon from '../components/Icon'
import { tr } from '../i18n'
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
      toast.success(user ? tr('Usuário atualizado', 'User updated') : tr('Usuário criado', 'User created'))
      onSaved(data)
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={user ? tr('Editar usuário', 'Edit user') : tr('Novo usuário', 'New user')}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} type="button">{tr('Cancelar', 'Cancel')}</button>
          <button className="btn btn-primary" form="user-form" disabled={busy}>
            {busy ? tr('Salvando…', 'Saving…') : tr('Salvar', 'Save')}
          </button>
        </>
      }
    >
      <form id="user-form" className="form" onSubmit={submit}>
        {error && <div className="alert alert-error" role="alert"><Icon name="alert" />{error}</div>}
        <div className="form-grid">
          <Field label={tr('Nome completo', 'Full name')} required error={errors.fullName}>
            <input value={form.fullName} onChange={set('fullName')} required autoFocus />
          </Field>
          <Field label="Email" required error={errors.email}>
            <input type="email" value={form.email} onChange={set('email')} required disabled={isSelf} />
          </Field>
          <Field label={tr('Perfil', 'Role')} required error={errors.role}>
            <select value={form.role} onChange={set('role')} disabled={isSelf}>
              {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}
            </select>
          </Field>
          <Field
            label={user ? tr('Nova senha', 'New password') : tr('Senha', 'Password')}
            required={!user}
            error={errors.password}
            hint={user ? tr('Deixe em branco para manter a atual', 'Leave blank to keep the current one') : tr('Mínimo de 8 caracteres', 'At least 8 characters')}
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
          {tr('Conta ativa', 'Active account')}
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
      toast.success(tr('Usuário excluído', 'User deleted'))
      setDeleting(null)
    } catch (err) {
      toast.error(errorMessage(err))
      setDeleting(null)
    }
  }

  return (
    <>
      <PageHeader title={tr('Usuários', 'Users')} subtitle={tr('Gira quem tem acesso à plataforma e com que perfil.', 'Manage who can access the platform and with which role.')}>
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          <Icon name="plus" /> {tr('Novo usuário', 'New user')}
        </button>
      </PageHeader>

      {loading ? (
        <Spinner />
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>{tr('Usuário', 'User')}</th>
                <th>{tr('Perfil', 'Role')}</th>
                <th>{tr('Estado', 'Status')}</th>
                <th>{tr('Criado em', 'Created')}</th>
                <th aria-label={tr('Ações', 'Actions')} />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="cell-entity">
                      <Avatar name={u.fullName} size="sm" />
                      <div>
                        <strong>{u.fullName}{u.id === me.id && <span className="you-tag">{tr('você', 'you')}</span>}</strong>
                        <small>{u.email}</small>
                      </div>
                    </div>
                  </td>
                  <td><RoleBadge role={u.role} /></td>
                  <td>{u.active ? <Badge tone="success">{tr('Ativo', 'Active')}</Badge> : <Badge tone="muted">{tr('Inativo', 'Inactive')}</Badge>}</td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td className="row-actions">
                    <button className="icon-btn" onClick={() => setEditing(u)} title={tr('Editar', 'Edit')} aria-label={tr(`Editar ${u.fullName}`, `Edit ${u.fullName}`)}>
                      <Icon name="edit" />
                    </button>
                    {u.id !== me.id && (
                      <button className="icon-btn danger" onClick={() => setDeleting(u)} title={tr('Excluir', 'Delete')} aria-label={tr(`Excluir ${u.fullName}`, `Delete ${u.fullName}`)}>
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
          title={tr('Excluir usuário', 'Delete user')}
          message={tr(`A conta de ${deleting.fullName} será excluída permanentemente.`, `${deleting.fullName}'s account will be permanently deleted.`)}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}

import { useEffect, useMemo, useState } from 'react'
import api, { errorMessage, fieldErrors } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import Modal, { ConfirmDialog } from '../components/Modal'
import Icon from '../components/Icon'
import { Avatar, EmptyState, Field, PageHeader, Spinner } from '../components/ui'

const EMPTY = { name: '', taxId: '', email: '', phone: '', address: '', city: '', country: 'Portugal' }

function ClientForm({ client, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(client ? { ...EMPTY, ...stripNulls(client) } : EMPTY)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    setError('')
    try {
      const { data } = client
        ? await api.put(`/clients/${client.id}`, form)
        : await api.post('/clients', form)
      toast.success(client ? 'Cliente atualizado' : 'Cliente criado')
      onSaved(data)
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={client ? 'Editar cliente' : 'Novo cliente'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} type="button">Cancelar</button>
          <button className="btn btn-primary" form="client-form" disabled={busy}>
            {busy ? 'A guardar…' : 'Guardar'}
          </button>
        </>
      }
    >
      <form id="client-form" className="form" onSubmit={submit}>
        {error && <div className="alert alert-error"><Icon name="alert" />{error}</div>}
        <div className="form-grid">
          <Field label="Nome" required error={errors.name}>
            <input value={form.name} onChange={set('name')} required autoFocus />
          </Field>
          <Field label="NIF" required error={errors.taxId}>
            <input value={form.taxId} onChange={set('taxId')} required maxLength={20} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field label="Telefone" error={errors.phone}>
            <input value={form.phone} onChange={set('phone')} maxLength={30} />
          </Field>
          <Field label="Morada" error={errors.address}>
            <input value={form.address} onChange={set('address')} />
          </Field>
          <Field label="Cidade" error={errors.city}>
            <input value={form.city} onChange={set('city')} />
          </Field>
          <Field label="País" error={errors.country}>
            <input value={form.country} onChange={set('country')} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}

function stripNulls(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v ?? '']))
}

export default function ClientsPage() {
  const { canDeleteClients } = useAuth()
  const toast = useToast()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    api.get('/clients')
      .then(({ data }) => setClients(data))
      .catch((err) => toast.error(errorMessage(err)))
      .finally(() => setLoading(false))
  }, [toast])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return clients
    return clients.filter((c) =>
      [c.name, c.taxId, c.email, c.city, c.phone].some((v) => v?.toLowerCase().includes(q)))
  }, [clients, query])

  const onSaved = (saved) => {
    setClients((list) => {
      const exists = list.some((c) => c.id === saved.id)
      const next = exists ? list.map((c) => (c.id === saved.id ? saved : c)) : [...list, saved]
      return next.sort((a, b) => a.name.localeCompare(b.name))
    })
    setEditing(null)
  }

  const remove = async () => {
    try {
      await api.delete(`/clients/${deleting.id}`)
      setClients((list) => list.filter((c) => c.id !== deleting.id))
      toast.success('Cliente eliminado')
      setDeleting(null)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="Clientes" subtitle={`${clients.length} clientes registados`}>
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          <Icon name="plus" /> Novo cliente
        </button>
      </PageHeader>

      <div className="toolbar">
        <div className="search">
          <Icon name="search" />
          <input placeholder="Pesquisar por nome, NIF, email ou cidade…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={query ? 'Nenhum cliente encontrado' : 'Ainda não há clientes'}
          text={query ? 'Experimente outro termo de pesquisa.' : 'Crie o primeiro cliente para começar a atribuir tarefas.'}
          action={!query && <button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" /> Novo cliente</button>}
        />
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Contacto</th>
                <th>Localização</th>
                <th className="num">Tarefas</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="cell-entity">
                      <Avatar name={c.name} size="sm" />
                      <div>
                        <strong>{c.name}</strong>
                        <small>NIF {c.taxId}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="cell-stack">
                      {c.email && <span><Icon name="mail" size={13} />{c.email}</span>}
                      {c.phone && <span><Icon name="phone" size={13} />{c.phone}</span>}
                      {!c.email && !c.phone && <span className="muted">—</span>}
                    </div>
                  </td>
                  <td>{[c.city, c.country].filter(Boolean).join(', ') || <span className="muted">—</span>}</td>
                  <td className="num"><span className="count-pill">{c.taskCount}</span></td>
                  <td className="row-actions">
                    <button className="icon-btn" onClick={() => setEditing(c)} title="Editar" aria-label={`Editar ${c.name}`}>
                      <Icon name="edit" />
                    </button>
                    {canDeleteClients && (
                      <button className="icon-btn danger" onClick={() => setDeleting(c)} title="Eliminar" aria-label={`Eliminar ${c.name}`}>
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

      {editing && <ClientForm client={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={onSaved} />}
      {deleting && (
        <ConfirmDialog
          title="Eliminar cliente"
          message={
            deleting.taskCount > 0
              ? `"${deleting.name}" e as suas ${deleting.taskCount} tarefas serão eliminados permanentemente.`
              : `"${deleting.name}" será eliminado permanentemente.`
          }
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}

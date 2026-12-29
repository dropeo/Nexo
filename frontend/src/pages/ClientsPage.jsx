import { useEffect, useMemo, useState } from 'react'
import api, { errorMessage, fieldErrors } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../components/Toast'
import Modal, { ConfirmDialog } from '../components/Modal'
import Icon from '../components/Icon'
import { tr } from '../i18n'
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
      toast.success(client ? tr('Cliente atualizado', 'Client updated') : tr('Cliente criado', 'Client created'))
      onSaved(data)
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <Modal
      title={client ? tr('Editar cliente', 'Edit client') : tr('Novo cliente', 'New client')}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} type="button">{tr('Cancelar', 'Cancel')}</button>
          <button className="btn btn-primary" form="client-form" disabled={busy}>
            {busy ? tr('Salvando…', 'Saving…') : tr('Salvar', 'Save')}
          </button>
        </>
      }
    >
      <form id="client-form" className="form" onSubmit={submit}>
        {error && <div className="alert alert-error" role="alert"><Icon name="alert" />{error}</div>}
        <div className="form-grid">
          <Field label={tr('Nome', 'Name')} required error={errors.name}>
            <input value={form.name} onChange={set('name')} required autoFocus />
          </Field>
          <Field label={tr('NIF', 'Tax ID')} required error={errors.taxId}>
            <input value={form.taxId} onChange={set('taxId')} required maxLength={20} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" value={form.email} onChange={set('email')} />
          </Field>
          <Field label={tr('Telefone', 'Phone')} error={errors.phone}>
            <input value={form.phone} onChange={set('phone')} maxLength={30} />
          </Field>
          <Field label={tr('Endereço', 'Address')} error={errors.address}>
            <input value={form.address} onChange={set('address')} />
          </Field>
          <Field label={tr('Cidade', 'City')} error={errors.city}>
            <input value={form.city} onChange={set('city')} />
          </Field>
          <Field label={tr('País', 'Country')} error={errors.country}>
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
      toast.success(tr('Cliente excluído', 'Client deleted'))
      setDeleting(null)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title={tr('Clientes', 'Clients')} subtitle={tr(`${clients.length} clientes registrados`, `${clients.length} clients registered`)}>
        <button className="btn btn-primary" onClick={() => setEditing({})}>
          <Icon name="plus" /> {tr('Novo cliente', 'New client')}
        </button>
      </PageHeader>

      <div className="toolbar">
        <div className="search">
          <Icon name="search" />
          <input type="search" aria-label={tr('Pesquisar clientes', 'Search clients')} placeholder={tr('Pesquisar por nome, NIF, email ou cidade…', 'Search by name, tax ID, email or city…')} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={query ? tr('Nenhum cliente encontrado', 'No clients found') : tr('Ainda não há clientes', 'No clients yet')}
          text={query ? tr('Experimente outro termo de pesquisa.', 'Try another search term.') : tr('Crie o primeiro cliente para começar a atribuir tarefas.', 'Create your first client to start assigning tasks.')}
          action={!query && <button className="btn btn-primary" onClick={() => setEditing({})}><Icon name="plus" /> {tr('Novo cliente', 'New client')}</button>}
        />
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr>
                <th>{tr('Cliente', 'Client')}</th>
                <th>{tr('Contato', 'Contact')}</th>
                <th>{tr('Localização', 'Location')}</th>
                <th className="num">{tr('Tarefas', 'Tasks')}</th>
                <th aria-label={tr('Ações', 'Actions')} />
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
                        <small>{tr('NIF', 'Tax ID')} {c.taxId}</small>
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
                    <button className="icon-btn" onClick={() => setEditing(c)} title={tr('Editar', 'Edit')} aria-label={tr(`Editar ${c.name}`, `Edit ${c.name}`)}>
                      <Icon name="edit" />
                    </button>
                    {canDeleteClients && (
                      <button className="icon-btn danger" onClick={() => setDeleting(c)} title={tr('Excluir', 'Delete')} aria-label={tr(`Excluir ${c.name}`, `Delete ${c.name}`)}>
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
          title={tr('Excluir cliente', 'Delete client')}
          message={
            deleting.taskCount > 0
              ? tr(`"${deleting.name}" e as suas ${deleting.taskCount} tarefas serão eliminados permanentemente.`, `"${deleting.name}" and its ${deleting.taskCount} tasks will be permanently deleted.`)
              : tr(`"${deleting.name}" será excluído permanentemente.`, `"${deleting.name}" will be permanently deleted.`)
          }
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}

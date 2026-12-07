import { tr } from '../i18n'
import { PRIORITIES, ROLES, STATUSES, initials } from '../constants'

export function Badge({ tone = 'neutral', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export const StatusBadge = ({ status }) => (
  <Badge tone={STATUSES[status]?.tone}>{STATUSES[status]?.label ?? status}</Badge>
)

export const PriorityBadge = ({ priority }) => (
  <Badge tone={PRIORITIES[priority]?.tone}>{PRIORITIES[priority]?.label ?? priority}</Badge>
)

export const RoleBadge = ({ role }) => <Badge tone={ROLES[role]?.tone}>{ROLES[role]?.label ?? role}</Badge>

export function Avatar({ name, size = 'md' }) {
  return (
    <span className={`avatar avatar-${size}`} title={name}>
      {initials(name)}
    </span>
  )
}

export function Field({ label, error, required, children, hint }) {
  return (
    <label className={`field ${error ? 'has-error' : ''}`}>
      <span className="field-label">
        {label}
        {required && <span className="required">*</span>}
      </span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  )
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}

export function Spinner({ label = tr('Carregando…', 'Loading…') }) {
  return (
    <div className="spinner-wrap">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  )
}

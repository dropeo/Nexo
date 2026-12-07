import { tr } from './i18n'

export const STATUSES = {
  PENDING: { get label() { return tr('Pendente', 'Pending') }, tone: 'neutral' },
  IN_PROGRESS: { get label() { return tr('Em progresso', 'In progress') }, tone: 'info' },
  COMPLETED: { get label() { return tr('Concluída', 'Completed') }, tone: 'success' },
  CANCELLED: { get label() { return tr('Cancelada', 'Cancelled') }, tone: 'muted' },
}

export const PRIORITIES = {
  LOW: { get label() { return tr('Baixa', 'Low') }, tone: 'muted' },
  MEDIUM: { get label() { return tr('Média', 'Medium') }, tone: 'info' },
  HIGH: { get label() { return tr('Alta', 'High') }, tone: 'warning' },
  CRITICAL: { get label() { return tr('Crítica', 'Critical') }, tone: 'danger' },
}

export const ROLES = {
  ADMIN: { get label() { return tr('Administrador', 'Administrator') }, tone: 'danger' },
  MANAGER: { get label() { return tr('Gestor', 'Manager') }, tone: 'warning' },
  USER: { get label() { return tr('Colaborador', 'Team member') }, tone: 'info' },
}

export const isActive = (task) => task.status === 'PENDING' || task.status === 'IN_PROGRESS'

export function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const isOverdue = (task) => isActive(task) && !!task.dueDate && task.dueDate < todayISO()

export function daysUntil(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number)
  const target = new Date(y, m - 1, d)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((target - today) / 86400000)
}

export function formatDate(isoDate) {
  if (!isoDate) return '—'
  const [y, m, d] = isoDate.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

export function dueLabel(isoDate) {
  if (!isoDate) return tr('Sem prazo', 'No due date')
  const days = daysUntil(isoDate)
  if (days === 0) return tr('Hoje', 'Today')
  if (days === 1) return tr('Amanhã', 'Tomorrow')
  if (days === -1) return tr('Ontem', 'Yesterday')
  if (days < 0) return tr(`Há ${-days} dias`, `${-days} days ago`)
  if (days <= 7) return tr(`Em ${days} dias`, `In ${days} days`)
  return formatDate(isoDate)
}

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

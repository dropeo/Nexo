export const STATUSES = {
  PENDING: { label: 'Pendente', tone: 'neutral' },
  IN_PROGRESS: { label: 'Em progresso', tone: 'info' },
  COMPLETED: { label: 'Concluída', tone: 'success' },
  CANCELLED: { label: 'Cancelada', tone: 'muted' },
}

export const PRIORITIES = {
  LOW: { label: 'Baixa', tone: 'muted' },
  MEDIUM: { label: 'Média', tone: 'info' },
  HIGH: { label: 'Alta', tone: 'warning' },
  CRITICAL: { label: 'Crítica', tone: 'danger' },
}

export const ROLES = {
  ADMIN: { label: 'Administrador', tone: 'danger' },
  MANAGER: { label: 'Gestor', tone: 'warning' },
  USER: { label: 'Colaborador', tone: 'info' },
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
  if (!isoDate) return 'Sem prazo'
  const days = daysUntil(isoDate)
  if (days === 0) return 'Hoje'
  if (days === 1) return 'Amanhã'
  if (days === -1) return 'Ontem'
  if (days < 0) return `Há ${-days} dias`
  if (days <= 7) return `Em ${days} dias`
  return formatDate(isoDate)
}

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('')
}

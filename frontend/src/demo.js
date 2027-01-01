// Demo mode (VITE_DEMO=true): an in-browser stand-in for the Spring Boot API, so the app
// runs on static hosting. Mirrors the backend's rules (roles, validation, ownership) and keeps
// data in localStorage. The real API lives in /backend.
import { read, write } from './storage.js'

const KEY = 'nexo_demo_db'
const PASSWORD = 'password123'
// The user's own calendar, as in todayISO(). The ISO date is in UTC: around midnight every task was a day off.
const day = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const now = () => new Date().toISOString()

function seed() {
  const users = [
    ['admin@example.com', 'Ana Ribeiro', 'ADMIN'], ['manager@example.com', 'Miguel Santos', 'MANAGER'],
    ['user@example.com', 'Joana Costa', 'USER'], ['rui@example.com', 'Rui Almeida', 'USER'],
  ].map(([email, fullName, role], i) => ({ id: i + 1, email, fullName, role, active: true, password: PASSWORD, createdAt: now() }))
  const clients = [
    ['Tech Solutions Lda', '501234567', 'contato@techsolutions.pt', '+351 21 123 4567', 'Rua da Inovação 10', 'Lisboa'],
    ['Digital Services SA', '502345678', 'geral@digitalservices.pt', '+351 22 987 6543', 'Avenida da Boavista 1200', 'Porto'],
    ['Enterprise Partners', '503456789', 'hello@enterprisepartners.pt', '+351 275 555 666', "Rua Marquês d'Ávila e Bolama 20", 'Covilhã'],
    ['Atlântico Logística', '504567890', 'ops@atlanticolog.pt', '+351 21 444 7788', 'Parque Industrial do Seixal, Lote 7', 'Seixal'],
    ['Clínica Vida Nova', '505678901', 'admin@vidanova.pt', '+351 239 800 900', 'Praça da República 5', 'Coimbra'],
  ].map(([name, taxId, email, phone, address, city], i) => ({ id: i + 1, name, taxId, email, phone, address, city, country: 'Portugal', createdAt: now() }))
  const tasks = [
    ['Implementar autenticação JWT', 'Login seguro com tokens JWT e perfis de acesso.', 'COMPLETED', 'HIGH', -20, 1, 1],
    ['Desenhar protótipo da interface', 'Wireframes e protótipo navegável para validação com o cliente.', 'IN_PROGRESS', 'HIGH', 3, 3, 1],
    ['Testes automatizados do backend', 'Cobertura dos serviços principais com JUnit e Mockito.', 'PENDING', 'MEDIUM', 12, 4, 2],
    ['Pipeline de CI/CD', 'Build, testes e deploy automático via GitHub Actions.', 'PENDING', 'CRITICAL', -2, 2, 2],
    ['Documentar API REST', 'Documentação dos endpoints com exemplos de pedidos e respostas.', 'IN_PROGRESS', 'MEDIUM', 6, 3, 3],
    ['Otimizar consultas à base de dados', 'Analisar planos de execução e criar índices em falta.', 'PENDING', 'LOW', 25, 1, 3],
    ['Migração de inventário', 'Migrar dados do sistema legado para a nova plataforma.', 'IN_PROGRESS', 'CRITICAL', 1, 2, 4],
    ['Relatório mensal de entregas', 'Dashboard com indicadores de entregas e atrasos.', 'COMPLETED', 'MEDIUM', -5, 4, 4],
    ['Agendamento online de consultas', 'Módulo de marcações com confirmação por email.', 'PENDING', 'HIGH', -1, 3, 5],
    ['Conformidade RGPD', 'Rever tratamento de dados pessoais e consentimentos.', 'IN_PROGRESS', 'HIGH', 9, 1, 5],
    ['Integração com faturação', 'Ligação ao software de faturação certificado.', 'CANCELLED', 'LOW', -10, 2, 1],
  ].map(([title, description, status, priority, due, ownerId, clientId], i) =>
    ({ id: i + 1, title, description, status, priority, dueDate: day(due), ownerId, clientId, createdAt: now(), updatedAt: now() }))
  return { users, clients, tasks, seq: 100 }
}

const load = () => { try { return JSON.parse(read('localStorage', KEY)) || seed() } catch { return seed() } }
const save = (db) => write('localStorage', KEY, JSON.stringify(db))

class HttpError { constructor(status, message, fields) { this.status = status; this.data = { message, fields } } }
const fail = (status, message, fields) => { throw new HttpError(status, message, fields) }
const required = (body, checks) => {
  const fields = {}
  for (const [k, msg] of checks) if (!String(body[k] ?? '').trim()) fields[k] = msg
  if (Object.keys(fields).length) fail(400, 'Dados inválidos', fields)
}

const userOut = ({ password, ...u }) => u // eslint-disable-line no-unused-vars
const clientOut = (db, c) => ({ ...c, taskCount: db.tasks.filter((t) => t.clientId === c.id).length })
const taskOut = (db, t) => ({
  ...t,
  clientName: db.clients.find((c) => c.id === t.clientId)?.name,
  ownerName: db.users.find((u) => u.id === t.ownerId)?.fullName,
})

function route(db, me, method, url, body) {
  const [, res, id, sub] = url.split('?')[0].split('/')
  const n = Number(id)
  const isAdmin = me?.role === 'ADMIN'

  if (res === 'auth') {
    if (id === 'login') {
      const u = db.users.find((x) => x.email === String(body.email || '').trim().toLowerCase())
      if (!u || u.password !== body.password || !u.active) fail(401, 'Email ou senha inválidos')
      return { token: 'demo.' + u.id, user: userOut(u) }
    }
    if (id === 'register') {
      required(body, [['fullName', 'Nome é obrigatório'], ['email', 'Email é obrigatório']])
      if (String(body.password || '').length < 8) fail(400, 'Dados inválidos', { password: 'A senha deve ter entre 8 e 72 caracteres' })
      if (db.users.some((x) => x.email === body.email.toLowerCase())) fail(409, 'Este email já está registrado')
      const u = { id: ++db.seq, email: body.email.toLowerCase(), fullName: body.fullName, role: 'USER', active: true, password: body.password, createdAt: now() }
      db.users.push(u)
      return { token: 'demo.' + u.id, user: userOut(u) }
    }
    if (!me) fail(401, 'Sessão expirada')
    return userOut(me)
  }
  if (!me) fail(401, 'Sessão expirada')

  if (res === 'clients') {
    if (method === 'get') return db.clients.map((c) => clientOut(db, c))
    if (method === 'delete') {
      if (!isAdmin && me.role !== 'MANAGER') fail(403, 'Não tem permissão para esta ação')
      if (db.tasks.some((t) => t.clientId === n)) fail(409, 'Cliente tem tarefas associadas')
      db.clients = db.clients.filter((c) => c.id !== n)
      return null
    }
    required(body, [['name', 'Nome é obrigatório'], ['taxId', 'NIF é obrigatório']])
    if (db.clients.some((c) => c.taxId === body.taxId && c.id !== n)) fail(409, 'Já existe um cliente com este NIF')
    const fields = ['name', 'taxId', 'email', 'phone', 'address', 'city', 'country']
    const data = Object.fromEntries(fields.map((k) => [k, body[k] ?? '']))
    if (method === 'post') { const c = { id: ++db.seq, ...data, createdAt: now() }; db.clients.push(c); return clientOut(db, c) }
    const c = db.clients.find((x) => x.id === n) || fail(404, 'Cliente não encontrado')
    Object.assign(c, data)
    return clientOut(db, c)
  }

  if (res === 'tasks') {
    if (method === 'get') return db.tasks.map((t) => taskOut(db, t))
    const t = n ? db.tasks.find((x) => x.id === n) || fail(404, 'Tarefa não encontrada') : null
    if (method === 'delete') {
      if (!isAdmin && me.role !== 'MANAGER' && t.ownerId !== me.id) fail(403, 'Só pode excluir tarefas atribuídas a si')
      db.tasks = db.tasks.filter((x) => x.id !== n)
      return null
    }
    if (sub === 'status') { t.status = body.status; t.updatedAt = now(); return taskOut(db, t) }
    required(body, [['title', 'Título é obrigatório'], ['clientId', 'Cliente é obrigatório']])
    const data = {
      title: body.title, description: body.description || '', status: body.status || t?.status || 'PENDING', priority: body.priority || t?.priority || 'MEDIUM',
      dueDate: body.dueDate || null, clientId: Number(body.clientId), ownerId: Number(body.ownerId) || t?.ownerId || me.id, updatedAt: now(),
    }
    if (t) { Object.assign(t, data); return taskOut(db, t) }
    const created = { id: ++db.seq, ...data, createdAt: now() }
    db.tasks.push(created)
    return taskOut(db, created)
  }

  if (res === 'users') {
    if (method === 'get') return db.users.map(userOut)
    if (!isAdmin) fail(403, 'Não tem permissão para esta ação')
    if (method === 'delete') {
      if (n === me.id) fail(400, 'Não pode excluir a sua própria conta')
      if (db.tasks.some((t) => t.ownerId === n)) fail(409, 'Usuário tem tarefas atribuídas')
      db.users = db.users.filter((u) => u.id !== n)
      return null
    }
    required(body, [['fullName', 'Nome é obrigatório'], ['email', 'Email é obrigatório'], ['role', 'Perfil é obrigatório']])
    const data = { fullName: body.fullName, email: body.email.toLowerCase(), role: body.role, active: body.active ?? true }
    if (method === 'post') {
      if (String(body.password || '').length < 8) fail(400, 'Dados inválidos', { password: 'A senha deve ter entre 8 e 72 caracteres' })
      const u = { id: ++db.seq, ...data, password: body.password, createdAt: now() }
      db.users.push(u)
      return userOut(u)
    }
    const u = db.users.find((x) => x.id === n) || fail(404, 'Usuário não encontrado')
    if (n === me.id && (data.role !== 'ADMIN' || !data.active)) fail(400, 'Não pode remover o seu próprio acesso de administrador')
    Object.assign(u, data, body.password ? { password: body.password } : {})
    return userOut(u)
  }
  fail(404, 'Não encontrado')
}

export function demoAdapter(config) {
  return new Promise((resolve, reject) => setTimeout(() => {
    const db = load()
    const token = String(config.headers?.Authorization || '').replace('Bearer demo.', '')
    const me = db.users.find((u) => String(u.id) === token && u.active)
    const body = typeof config.data === 'string' ? JSON.parse(config.data || '{}') : config.data || {}
    const base = { config, headers: {}, request: {} }
    try {
      const data = route(db, me, config.method, config.url, body)
      save(db)
      resolve({ ...base, data, status: data === null ? 204 : 200, statusText: 'OK' })
    } catch (e) {
      if (!(e instanceof HttpError)) return reject(e)
      reject(Object.assign(new Error(e.data.message), { config, response: { ...base, status: e.status, data: e.data } }))
    }
  }, 150))
}

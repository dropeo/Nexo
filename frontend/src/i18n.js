import { useSyncExternalStore } from 'react'
import { read, write } from './storage'

// PT/EN sem biblioteca: tr('pt', 'en') junto do texto. A App subscreve useLang(), por isso trocar redesenha tudo.
// Cada visita abre em inglês; a escolha de PT só dura enquanto o separador estiver aberto.
const KEY = 'nexo.lang'
const listeners = new Set()

let lang = read('sessionStorage', KEY) === 'pt' ? 'pt' : 'en'
document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'

export const getLang = () => lang

export function setLang(next) {
  lang = next
  write('sessionStorage', KEY, next)
  document.documentElement.lang = next === 'pt' ? 'pt-BR' : 'en'
  listeners.forEach((l) => l())
}

export function useLang() {
  return useSyncExternalStore((cb) => {
    listeners.add(cb)
    return () => void listeners.delete(cb)
  }, getLang)
}

export const tr = (pt, en) => (lang === 'pt' ? pt : en)

// Dados de demonstração e mensagens da API chegam em português; traduzidos só na hora de mostrar.
const DATA = {
  'Implementar autenticação JWT': 'Implement JWT authentication',
  'Login seguro com tokens JWT e perfis de acesso.': 'Secure login with JWT tokens and access roles.',
  'Desenhar protótipo da interface': 'Design the UI prototype',
  'Wireframes e protótipo navegável para validação com o cliente.': 'Wireframes and a clickable prototype to validate with the client.',
  'Testes automatizados do backend': 'Automated backend tests',
  'Cobertura dos serviços principais com JUnit e Mockito.': 'Cover the main services with JUnit and Mockito.',
  'Pipeline de CI/CD': 'CI/CD pipeline',
  'Build, testes e deploy automático via GitHub Actions.': 'Build, tests and automatic deploy with GitHub Actions.',
  'Documentar API REST': 'Document the REST API',
  'Documentação dos endpoints com exemplos de pedidos e respostas.': 'Endpoint docs with request and response examples.',
  'Otimizar consultas à base de dados': 'Optimise database queries',
  'Analisar planos de execução e criar índices em falta.': 'Review query plans and add missing indexes.',
  'Migração de inventário': 'Inventory migration',
  'Migrar dados do sistema legado para a nova plataforma.': 'Move data from the legacy system to the new platform.',
  'Relatório mensal de entregas': 'Monthly delivery report',
  'Dashboard com indicadores de entregas e atrasos.': 'Dashboard with delivery and delay indicators.',
  'Agendamento online de consultas': 'Online appointment booking',
  'Módulo de marcações com confirmação por email.': 'Booking module with email confirmation.',
  'Conformidade RGPD': 'GDPR compliance',
  'Rever tratamento de dados pessoais e consentimentos.': 'Review personal data handling and consents.',
  'Integração com faturação': 'Invoicing integration',
  'Ligação ao software de faturação certificado.': 'Connect to the certified invoicing software.',
  'Email ou senha inválidos': 'Invalid email or password',
  'Dados inválidos': 'Invalid data',
  'Nome é obrigatório': 'Name is required',
  'Email é obrigatório': 'Email is required',
  'NIF é obrigatório': 'Tax ID is required',
  'Título é obrigatório': 'Title is required',
  'Cliente é obrigatório': 'Client is required',
  'Perfil é obrigatório': 'Role is required',
  'A senha deve ter entre 8 e 72 caracteres': 'Password must be 8 to 72 characters',
  'Senha demasiado longa': 'Password is too long',
  'Este email já está registrado': 'This email is already registered',
  'Sessão expirada': 'Session expired',
  'Não tem permissão para esta ação': 'You are not allowed to do this',
  'Cliente tem tarefas associadas': 'This client has tasks linked to it',
  'Já existe um cliente com este NIF': 'A client with this tax ID already exists',
  'Cliente não encontrado': 'Client not found',
  'Tarefa não encontrada': 'Task not found',
  'Só pode excluir tarefas atribuídas a si': 'You can only delete tasks assigned to you',
  'Não pode excluir a sua própria conta': 'You cannot delete your own account',
  'Usuário tem tarefas atribuídas': 'This user has tasks assigned',
  'Usuário não encontrado': 'User not found',
  'Não pode remover o seu próprio acesso de administrador': 'You cannot remove your own admin access',
  'Não encontrado': 'Not found',
}

/** Traduz um texto vindo dos dados ou da API; o que não conhece fica como está. */
export const td = (text) => (lang === 'en' && text && DATA[text]) || text

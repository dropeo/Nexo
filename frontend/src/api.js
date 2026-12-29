import axios from 'axios'
import { demoAdapter } from './demo.js'
import { td, tr } from './i18n'
import { read } from './storage'

export const TOKEN_KEY = 'nexo_token'

// Timeout de 15 s: se o servidor não responder, o ecrã mostra o erro em vez de ficar a carregar para sempre
const api = axios.create({ baseURL: '/api', timeout: 15000 })

// Static demo build (VITE_DEMO=true): the API runs in the browser, see demo.js.
if (import.meta.env.VITE_DEMO === 'true') api.defaults.adapter = demoAdapter

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

api.interceptors.request.use((config) => {
  const token = read('localStorage', TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/')
    if (error.response?.status === 401 && !isAuthCall && unauthorizedHandler) {
      unauthorizedHandler()
    }
    return Promise.reject(error)
  }
)

export function errorMessage(error, fallback = tr('Ocorreu um erro inesperado', 'Something went wrong')) {
  if (error?.response?.data?.message) return td(error.response.data.message)
  if (error?.code === 'ECONNABORTED') return tr('O servidor demorou demasiado a responder. Tente novamente.', 'The server took too long to respond. Try again.')
  if (error?.response?.status === 429) return tr('Demasiados pedidos. Aguarde um pouco e tente novamente.', 'Too many requests. Wait a moment and try again.')
  if (error?.request && !error.response) return tr('Não foi possível contactar o servidor', 'Could not reach the server')
  return fallback
}

export function fieldErrors(error) {
  const fields = error?.response?.data?.fields || {}
  return Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, td(v)]))
}

export default api

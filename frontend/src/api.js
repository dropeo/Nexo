import axios from 'axios'
import { demoAdapter } from './demo.js'

export const TOKEN_KEY = 'nexo_token'

const api = axios.create({ baseURL: '/api' })

// Static demo build (VITE_DEMO=true): the API runs in the browser, see demo.js.
if (import.meta.env.VITE_DEMO === 'true') api.defaults.adapter = demoAdapter

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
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

export function errorMessage(error, fallback = 'Ocorreu um erro inesperado') {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.response?.status === 429) return 'Demasiados pedidos. Aguarde um pouco e tente novamente.'
  if (error?.request && !error.response) return 'Não foi possível contactar o servidor'
  return fallback
}

export function fieldErrors(error) {
  return error?.response?.data?.fields || {}
}

export default api

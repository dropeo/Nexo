import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api, { TOKEN_KEY, setUnauthorizedHandler } from './api'
import { read, write } from './storage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  const logout = useCallback(() => {
    write('localStorage', TOKEN_KEY, null)
    setUser(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    if (!read('localStorage', TOKEN_KEY)) {
      setReady(true)
      return
    }
    api.get('/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => logout())
      .finally(() => setReady(true))
  }, [logout])

  const startSession = ({ token, user }) => {
    write('localStorage', TOKEN_KEY, token)
    setUser(user)
  }

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    startSession(data)
  }

  const register = async (fullName, email, password) => {
    const { data } = await api.post('/auth/register', { fullName, email, password })
    startSession(data)
  }

  const value = {
    user,
    ready,
    login,
    register,
    logout,
    isAdmin: user?.role === 'ADMIN',
    canDeleteClients: user?.role === 'ADMIN' || user?.role === 'MANAGER',
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import Icon from './Icon'
import { tr } from '../i18n'

const ToastContext = createContext(null)
let nextId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const push = useCallback((type, message) => {
    const id = nextId++
    setToasts((list) => [...list, { id, type, message }])
    setTimeout(() => dismiss(id), type === 'error' ? 8000 : 4000) // um erro precisa de tempo para ser lido
  }, [dismiss])

  const api = useMemo(() => ({
    success: (message) => push('success', message),
    error: (message) => push('error', message),
  }), [push])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`} role={t.type === 'error' ? 'alert' : undefined}>
            <Icon name={t.type === 'success' ? 'check' : 'alert'} />
            <span>{t.message}</span>
            <button className="icon-btn" onClick={() => dismiss(t.id)} aria-label={tr('Fechar', 'Close')}>
              <Icon name="close" size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}

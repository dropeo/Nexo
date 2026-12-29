// O browser pode bloquear o armazenamento (cookies bloqueados) ou tê-lo cheio. Nenhum dos casos pode impedir
// a aplicação de abrir: o valor fica então em memória e dura até a página ser recarregada.
const memory = new Map()

export function read(store, key) {
  if (memory.has(store + key)) return memory.get(store + key)
  try {
    return window[store].getItem(key)
  } catch {
    return null
  }
}

export function write(store, key, value) {
  memory.delete(store + key)
  try {
    if (value === null) window[store].removeItem(key)
    else window[store].setItem(key, value)
  } catch {
    memory.set(store + key, value)
  }
}

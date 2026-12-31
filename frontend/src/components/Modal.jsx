import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import { tr } from '../i18n'

export default function Modal({ title, onClose, children, footer, size = 'md' }) {
  const dialog = useRef(null)
  const opened = useRef(document.activeElement) // antes de o autoFocus mudar o foco

  // O foco entra no diálogo ao abrir (um campo com autoFocus fica com ele) e volta ao botão de origem ao fechar
  useEffect(() => {
    const opener = opened.current, node = dialog.current
    if (!node.contains(document.activeElement)) node.focus()
    return () => { if (!node.isConnected && opener?.isConnected) opener.focus() }
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      // O Tab dá a volta dentro do diálogo em vez de sair para a página que está por trás
      const items = [...dialog.current.querySelectorAll('button, input, select, textarea, a[href]')].filter((x) => !x.disabled)
      const first = items[0], last = items.at(-1), at = document.activeElement
      if (e.shiftKey ? at === first || at === dialog.current : at === last) {
        e.preventDefault()
        ;(e.shiftKey ? last : first)?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal modal-${size}`} role="dialog" ref={dialog} tabIndex={-1} aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={tr('Fechar', 'Close')}>
            <Icon name="close" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={title}
      onClose={busy ? () => {} : onClose}
      size="sm"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>{tr('Cancelar', 'Cancel')}</button>
          <button className="btn btn-danger" onClick={confirm} disabled={busy}>
            {busy ? tr('Excluindo…', 'Deleting…') : confirmLabel ?? tr('Excluir', 'Delete')}
          </button>
        </>
      }
    >
      <p className="confirm-text">{message}</p>
    </Modal>
  )
}

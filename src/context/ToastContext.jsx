import { createContext, useState, useCallback, useRef } from 'react'

export const ToastContext = createContext(null)

const ICONS = {
  success: 'fa-solid fa-circle-check',
  error: 'fa-solid fa-circle-exclamation',
  warning: 'fa-solid fa-triangle-exclamation',
  info: 'fa-solid fa-circle-info',
}

const THEMES = {
  success: {
    border: 'rgba(16, 185, 129, 0.45)',
    iconColor: '#34D399',
    glow: 'rgba(16, 185, 129, 0.2)',
    badgeBg: 'rgba(16, 185, 129, 0.15)',
    titleColor: '#A7F3D0',
  },
  error: {
    border: 'rgba(239, 68, 68, 0.45)',
    iconColor: '#F87171',
    glow: 'rgba(239, 68, 68, 0.2)',
    badgeBg: 'rgba(239, 68, 68, 0.15)',
    titleColor: '#FECACA',
  },
  warning: {
    border: 'rgba(245, 158, 11, 0.45)',
    iconColor: '#FBBF24',
    glow: 'rgba(245, 158, 11, 0.2)',
    badgeBg: 'rgba(245, 158, 11, 0.15)',
    titleColor: '#FDE68A',
  },
  info: {
    border: 'rgba(200, 169, 81, 0.45)',
    iconColor: '#C8A951',
    glow: 'rgba(200, 169, 81, 0.2)',
    badgeBg: 'rgba(200, 169, 81, 0.15)',
    titleColor: '#FDE047',
  },
}

function ToastItem({ toast, onRemove }) {
  const theme = THEMES[toast.type] || THEMES.info
  const icon = ICONS[toast.type] || ICONS.info

  return (
    <div
      role="alert"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.875rem',
        padding: '0.9rem 1.15rem',
        borderRadius: '0.75rem',
        background: 'linear-gradient(135deg, rgba(26, 20, 48, 0.97) 0%, rgba(14, 10, 30, 0.98) 100%)',
        border: `1px solid ${theme.border}`,
        boxShadow: `0 10px 30px rgba(0, 0, 0, 0.6), 0 0 20px ${theme.glow}`,
        backdropFilter: 'blur(16px)',
        color: '#F1EFE7',
        minWidth: '280px',
        maxWidth: '420px',
        width: '100%',
        boxSizing: 'border-box',
        animation: 'toastSlideIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        pointerEvents: 'auto',
      }}
    >
      <div
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          background: theme.badgeBg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: '1px',
        }}
      >
        <i className={icon} style={{ color: theme.iconColor, fontSize: '0.95rem' }} />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {toast.title && (
          <div
            style={{
              fontWeight: 700,
              fontSize: '0.875rem',
              color: theme.titleColor,
              marginBottom: '0.2rem',
              fontFamily: 'var(--font-family-display)',
              letterSpacing: '0.01em',
            }}
          >
            {toast.title}
          </div>
        )}
        <div
          style={{
            fontSize: '0.84rem',
            lineHeight: 1.45,
            color: '#E5E7EB',
            wordBreak: 'break-word',
          }}
        >
          {toast.message}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onRemove(toast.id)}
        aria-label="Close notification"
        style={{
          background: 'none',
          border: 'none',
          color: '#9CA3AF',
          cursor: 'pointer',
          padding: '0.2rem',
          fontSize: '0.875rem',
          marginLeft: '0.25rem',
          flexShrink: 0,
          transition: 'color 0.15s ease',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = '#F1EFE7')}
        onMouseLeave={(e) => (e.currentTarget.style.color = '#9CA3AF')}
      >
        <i className="fa-solid fa-xmark" />
      </button>
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const timersRef = useRef(new Map())

  const removeToast = useCallback((id) => {
    if (timersRef.current.has(id)) {
      clearTimeout(timersRef.current.get(id))
      timersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    ({ type = 'info', title = '', message = '', duration = 4000 }) => {
      const id = Date.now().toString() + Math.random().toString(36).slice(2, 6)
      const newToast = { id, type, title, message, duration }

      setToasts((prev) => {
        // Keep at most 2 previous toasts so total visible is capped at 3
        const trimmed = prev.slice(-2)
        return [...trimmed, newToast]
      })

      if (duration > 0) {
        const timer = setTimeout(() => {
          removeToast(id)
        }, duration)
        timersRef.current.set(id, timer)
      }

      return id
    },
    [removeToast]
  )

  const toast = {
    success: (message, title = '', duration = 4000) =>
      showToast({ type: 'success', title, message, duration }),
    error: (message, title = '', duration = 4500) =>
      showToast({ type: 'error', title, message, duration }),
    warning: (message, title = '', duration = 4000) =>
      showToast({ type: 'warning', title, message, duration }),
    info: (message, title = '', duration = 4000) =>
      showToast({ type: 'info', title, message, duration }),
  }

  return (
    <ToastContext.Provider value={{ showToast, toast, removeToast }}>
      {children}
      {/* Fixed top-right container */}
      <div
        aria-live="polite"
        style={{
          position: 'fixed',
          top: '1.25rem',
          right: '1.25rem',
          zIndex: 999999,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.65rem',
          maxWidth: 'calc(100vw - 2.5rem)',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onRemove={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

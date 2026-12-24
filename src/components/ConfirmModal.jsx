import { useEffect } from 'react'

/**
 * Reusable Confirmation Modal Component
 * Supports custom title, message, variants (danger, warning, primary),
 * animations, keyboard navigation (Esc to close), and outside click dismissal.
 */
export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  showCancel = true,
  variant = 'danger',
  icon,
  isLoading = false,
}) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isLoading) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    // Prevent background scrolling
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = originalOverflow
    }
  }, [isOpen, isLoading, onClose])

  if (!isOpen) return null

  const isDanger = variant === 'danger'
  const isWarning = variant === 'warning'
  const isSuccess = variant === 'success'
  const isInfo = variant === 'info'

  const accentColor = isDanger
    ? '#EF4444'
    : isWarning
    ? '#F59E0B'
    : isSuccess
    ? '#34D399'
    : isInfo
    ? '#38BDF8'
    : '#C8A951'

  const accentBg = isDanger
    ? 'rgba(239, 68, 68, 0.12)'
    : isWarning
    ? 'rgba(245, 158, 11, 0.12)'
    : isSuccess
    ? 'rgba(52, 211, 153, 0.12)'
    : isInfo
    ? 'rgba(56, 189, 248, 0.12)'
    : 'rgba(200, 169, 81, 0.12)'

  const accentBorder = isDanger
    ? 'rgba(239, 68, 68, 0.3)'
    : isWarning
    ? 'rgba(245, 158, 11, 0.3)'
    : isSuccess
    ? 'rgba(52, 211, 153, 0.3)'
    : isInfo
    ? 'rgba(56, 189, 248, 0.3)'
    : 'rgba(200, 169, 81, 0.3)'

  const defaultIcon = isDanger ? (
    <i className="fa-solid fa-triangle-exclamation" style={{ color: accentColor, fontSize: '1.35rem' }} />
  ) : isWarning ? (
    <i className="fa-solid fa-circle-exclamation" style={{ color: accentColor, fontSize: '1.35rem' }} />
  ) : isSuccess ? (
    <i className="fa-solid fa-circle-check" style={{ color: accentColor, fontSize: '1.35rem' }} />
  ) : isInfo ? (
    <i className="fa-solid fa-circle-info" style={{ color: accentColor, fontSize: '1.35rem' }} />
  ) : (
    <i className="fa-solid fa-circle-question" style={{ color: accentColor, fontSize: '1.35rem' }} />
  )

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose()
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem',
        background: 'rgba(5, 3, 15, 0.78)',
        backdropFilter: 'blur(8px)',
        animation: 'fadeIn 0.2s ease-out forwards',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        style={{
          width: '100%',
          maxWidth: '440px',
          background: 'linear-gradient(145deg, rgba(25, 20, 48, 0.98), rgba(14, 11, 30, 0.98))',
          border: `1px solid ${accentBorder}`,
          borderRadius: '1.25rem',
          boxShadow: `0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px ${accentBorder}`,
          overflow: 'hidden',
          animation: 'scaleUp 0.22s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        }}
      >
        {/* Top Header Bar */}
        <div
          style={{
            padding: '1.5rem 1.5rem 1rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              background: accentBg,
              border: `1px solid ${accentBorder}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {icon || defaultIcon}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <h3
              id="confirm-modal-title"
              style={{
                fontFamily: 'var(--font-family-display)',
                fontWeight: 700,
                fontSize: '1.15rem',
                color: '#F1EFE7',
                marginBottom: '0.35rem',
                lineHeight: 1.3,
              }}
            >
              {title}
            </h3>
            <div
              style={{
                color: '#9CA3AF',
                fontSize: '0.88rem',
                lineHeight: 1.55,
              }}
            >
              {message}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close modal"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#6B7280',
              cursor: 'pointer',
              padding: '0.25rem',
              borderRadius: '0.375rem',
              fontSize: '1rem',
              transition: 'color 0.15s ease',
              lineHeight: 1,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#F1EFE7')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#6B7280')}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Action Buttons Footer */}
        <div
          style={{
            padding: '1rem 1.5rem 1.35rem',
            background: 'rgba(0, 0, 0, 0.25)',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.75rem',
          }}
        >
          {showCancel && (
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              style={{
                padding: '0.65rem 1.2rem',
                borderRadius: '0.625rem',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#D1D5DB',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!isLoading) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'
                  e.currentTarget.style.color = '#FFFFFF'
                }
              }}
              onMouseLeave={(e) => {
                if (!isLoading) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'
                  e.currentTarget.style.color = '#D1D5DB'
                }
              }}
            >
              {cancelText}
            </button>
          )}

          <button
            type="button"
            onClick={onConfirm || onClose}
            disabled={isLoading}
            style={{
              padding: '0.65rem 1.35rem',
              borderRadius: '0.625rem',
              background: isDanger
                ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                : isWarning
                ? 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)'
                : isSuccess
                ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                : isInfo
                ? 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)'
                : 'linear-gradient(135deg, #C8A951 0%, #A88938 100%)',
              border: 'none',
              color: isDanger || isWarning || isSuccess || isInfo ? '#FFFFFF' : '#0A0615',
              fontSize: '0.875rem',
              fontWeight: 700,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              boxShadow: isDanger
                ? '0 4px 14px rgba(239, 68, 68, 0.4)'
                : isWarning
                ? '0 4px 14px rgba(245, 158, 11, 0.4)'
                : isSuccess
                ? '0 4px 14px rgba(16, 185, 129, 0.4)'
                : isInfo
                ? '0 4px 14px rgba(14, 165, 233, 0.4)'
                : '0 4px 14px rgba(200, 169, 81, 0.4)',
              transition: 'all 0.15s ease',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
            onMouseEnter={(e) => {
              if (!isLoading) {
                e.currentTarget.style.transform = 'translateY(-1px)'
                e.currentTarget.style.boxShadow = isDanger
                  ? '0 6px 20px rgba(239, 68, 68, 0.55)'
                  : isWarning
                  ? '0 6px 20px rgba(245, 158, 11, 0.55)'
                  : isSuccess
                  ? '0 6px 20px rgba(16, 185, 129, 0.55)'
                  : isInfo
                  ? '0 6px 20px rgba(14, 165, 233, 0.55)'
                  : '0 6px 20px rgba(200, 169, 81, 0.55)'
              }
            }}
            onMouseLeave={(e) => {
              if (!isLoading) {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = isDanger
                  ? '0 4px 14px rgba(239, 68, 68, 0.4)'
                  : isWarning
                  ? '0 4px 14px rgba(245, 158, 11, 0.4)'
                  : isSuccess
                  ? '0 4px 14px rgba(16, 185, 129, 0.4)'
                  : isInfo
                  ? '0 4px 14px rgba(14, 165, 233, 0.4)'
                  : '0 4px 14px rgba(200, 169, 81, 0.4)'
              }
            }}
          >
            {isLoading && <i className="fa-solid fa-spinner fa-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

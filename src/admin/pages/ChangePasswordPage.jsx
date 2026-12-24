import { useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAdminAuth } from '../context/AdminAuthContext'
import useToast from '../../hooks/useToast'

export default function ChangePasswordPage() {
  const { apiCall, user } = useAdminAuth()
  const { toast } = useToast()

  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [saving, setSaving] = useState(false)

  const set = (key, val) => {
    setForm(prev => ({ ...prev, [key]: val }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.currentPassword) {
      toast.error('Please enter your current password.')
      return
    }

    if (form.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long.')
      return
    }

    if (form.newPassword !== form.confirmPassword) {
      toast.error('New passwords do not match.')
      return
    }

    if (form.currentPassword === form.newPassword) {
      toast.error('New password must be different from current password.')
      return
    }

    setSaving(true)
    try {
      await apiCall('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
        }),
      })

      toast.success('Your password has been changed successfully!')
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      toast.error(err.message || 'Failed to change password.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem', maxWidth: '640px' }}>
        <h1 className="admin-title">Change Password</h1>
        <p className="admin-muted">
          Update the login password for your administrator account ({user?.email}).
        </p>

        <form onSubmit={handleSubmit} className="glass-card" style={{ padding: '1.75rem', marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          
          {/* Current Password */}
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.4rem', color: '#F1EFE7' }}>
              Current Password *
            </label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                required
                type={showCurrent ? 'text' : 'password'}
                placeholder="Enter current password"
                value={form.currentPassword}
                onChange={e => set('currentPassword', e.target.value)}
                style={{ paddingRight: '2.5rem', width: '100%' }}
              />
              <button
                type="button"
                onClick={() => setShowCurrent(v => !v)}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: showCurrent ? '#C8A951' : '#9CA3AF',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  fontSize: '0.9rem',
                }}
                title={showCurrent ? 'Hide password' : 'Show password'}
              >
                <i className={showCurrent ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'} />
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.4rem', color: '#F1EFE7' }}>
              New Password *
            </label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                required
                type={showNew ? 'text' : 'password'}
                placeholder="Enter new password (min 6 characters)"
                value={form.newPassword}
                onChange={e => set('newPassword', e.target.value)}
                style={{ paddingRight: '2.5rem', width: '100%' }}
              />
              <button
                type="button"
                onClick={() => setShowNew(v => !v)}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: showNew ? '#C8A951' : '#9CA3AF',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  fontSize: '0.9rem',
                }}
                title={showNew ? 'Hide password' : 'Show password'}
              >
                <i className={showNew ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'} />
              </button>
            </div>
            <small style={{ color: '#6B7280', fontSize: '0.78rem', marginTop: '0.3rem', display: 'block' }}>
              Must contain at least 6 characters.
            </small>
          </div>

          {/* Confirm New Password */}
          <div>
            <label className="form-label" style={{ display: 'block', marginBottom: '0.4rem', color: '#F1EFE7' }}>
              Confirm New Password *
            </label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-input"
                required
                type={showConfirm ? 'text' : 'password'}
                placeholder="Re-enter new password"
                value={form.confirmPassword}
                onChange={e => set('confirmPassword', e.target.value)}
                style={{ paddingRight: '2.5rem', width: '100%' }}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(v => !v)}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: showConfirm ? '#C8A951' : '#9CA3AF',
                  cursor: 'pointer',
                  padding: '0.25rem',
                  fontSize: '0.9rem',
                }}
                title={showConfirm ? 'Hide password' : 'Show password'}
              >
                <i className={showConfirm ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.7rem 1.5rem' }}
            >
              {saving ? <i className="fa-solid fa-spinner fa-spin" /> : <i className="fa-solid fa-lock" />}
              {saving ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>

        </form>
      </div>
    </AdminLayout>
  )
}

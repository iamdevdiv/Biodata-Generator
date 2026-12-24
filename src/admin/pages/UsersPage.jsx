import { useEffect, useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAdminAuth } from '../context/AdminAuthContext'
import useToast from '../../hooks/useToast'
import ConfirmModal from '../../components/ConfirmModal'

export default function UsersPage() {
  const { user: currentUser, apiCall } = useAdminAuth()
  const { toast } = useToast()

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // Add Modal State
  const [showAddModal, setShowAddModal] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'admin' })
  const [showPassword, setShowPassword] = useState(false)
  const [creating, setCreating] = useState(false)

  // Edit Modal State
  const [editingUser, setEditingUser] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'admin', isActive: true, password: '' })
  const [showEditPassword, setShowEditPassword] = useState(false)
  const [updating, setUpdating] = useState(false)

  // Delete Confirm Modal State
  const [userToDelete, setUserToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const data = await apiCall('/auth/users')
      setUsers(data.users || [])
    } catch (e) {
      toast.error(e.message || 'Failed to load administrators')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // ── Create Administrator ─────────────────────────────
  async function handleCreate(e) {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      toast.error('Please fill in all required fields.')
      return
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters long.')
      return
    }

    setCreating(true)
    try {
      await apiCall('/auth/users', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: form.role,
        }),
      })
      setForm({ name: '', email: '', password: '', role: 'admin' })
      setShowPassword(false)
      setShowAddModal(false)
      toast.success('Administrator added successfully!')
      load()
    } catch (e) {
      toast.error(e.message || 'Failed to add administrator.')
    } finally {
      setCreating(false)
    }
  }

  // ── Edit Administrator ───────────────────────────────
  function openEdit(u) {
    setEditingUser(u)
    setEditForm({
      name: u.name,
      email: u.email,
      role: u.role || 'admin',
      isActive: u.isActive !== false,
      password: '',
    })
    setShowEditPassword(false)
  }

  async function handleUpdate(e) {
    e.preventDefault()
    if (!editingUser) return

    if (!editForm.name.trim() || !editForm.email.trim()) {
      toast.error('Name and email are required.')
      return
    }

    if (editForm.password && editForm.password.trim().length < 6) {
      toast.error('New password must be at least 6 characters long.')
      return
    }

    setUpdating(true)
    try {
      const payload = {
        name: editForm.name.trim(),
        email: editForm.email.trim().toLowerCase(),
        role: editForm.role,
        isActive: editForm.isActive,
      }
      if (editForm.password && editForm.password.trim()) {
        payload.password = editForm.password.trim()
      }

      await apiCall(`/auth/users/${editingUser._id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })

      toast.success(`Administrator "${editForm.name}" updated successfully!`)
      setEditingUser(null)
      load()
    } catch (e) {
      toast.error(e.message || 'Failed to update administrator.')
    } finally {
      setUpdating(false)
    }
  }

  // ── Quick Toggle Status ──────────────────────────────
  async function toggleStatus(targetUser) {
    if (targetUser._id === currentUser?._id) {
      toast.error('You cannot disable your own administrator account.')
      return
    }
    try {
      await apiCall(`/auth/users/${targetUser._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !targetUser.isActive }),
      })
      toast.success(`Administrator "${targetUser.name}" ${targetUser.isActive ? 'disabled' : 'enabled'}.`)
      load()
    } catch (e) {
      toast.error(e.message || 'Failed to update user status.')
    }
  }

  // ── Delete Administrator ─────────────────────────────
  async function confirmDelete() {
    if (!userToDelete) return
    if (userToDelete._id === currentUser?._id) {
      toast.error('You cannot delete your own administrator account.')
      setUserToDelete(null)
      return
    }

    setDeleting(true)
    try {
      await apiCall(`/auth/users/${userToDelete._id}`, {
        method: 'DELETE',
      })
      toast.success(`Administrator "${userToDelete.name}" deleted successfully.`)
      setUserToDelete(null)
      load()
    } catch (e) {
      toast.error(e.message || 'Failed to delete administrator.')
    } finally {
      setDeleting(false)
    }
  }

  // Filtered list
  const filteredUsers = users.filter(u => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    )
  })

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem', maxWidth: 1050 }}>
        
        {/* Header with Title and Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <h1 className="admin-title">Administrator Management</h1>
            <p className="admin-muted">
              Create, edit, enable, disable, or delete staff administrator accounts.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={load}
              disabled={loading}
              style={{ fontSize: '0.85rem', padding: '0.5rem 0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <i className={`fa-solid fa-arrows-rotate ${loading ? 'fa-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setShowAddModal(true)}
              style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
            >
              <i className="fa-solid fa-plus" />
              Add Administrator
            </button>
          </div>
        </div>

        {/* Users Table Card */}
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          
          {/* Table Toolbar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ color: '#F1EFE7', fontWeight: 600, fontSize: '0.95rem' }}>
              All Administrators ({filteredUsers.length})
            </div>
            <div style={{ position: 'relative', minWidth: '240px' }}>
              <input
                className="form-input"
                type="text"
                placeholder="Search by name, email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: '2rem', fontSize: '0.85rem', padding: '0.45rem 0.65rem 0.45rem 2rem' }}
              />
              <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: '0.8rem' }} />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Last Login</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>
                      {loading ? 'Loading administrators...' : 'No administrators found.'}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map(u => {
                    const isSelf = u._id === currentUser?._id
                    return (
                      <tr key={u._id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <strong style={{ color: '#F1EFE7' }}>{u.name}</strong>
                            {isSelf && (
                              <span style={{ fontSize: '0.68rem', padding: '0.1rem 0.4rem', background: 'rgba(200, 169, 81, 0.2)', color: '#C8A951', borderRadius: '4px', fontWeight: 600 }}>
                                You
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ color: '#9CA3AF' }}>{u.email}</td>
                        <td>
                          {/* Compact, clean, non-wrapping role badge */}
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            whiteSpace: 'nowrap',
                            background: u.role === 'superadmin' ? 'rgba(200, 169, 81, 0.15)' : 'rgba(56, 189, 248, 0.12)',
                            border: u.role === 'superadmin' ? '1px solid rgba(200, 169, 81, 0.35)' : '1px solid rgba(56, 189, 248, 0.3)',
                            color: u.role === 'superadmin' ? '#FCD34D' : '#7DD3FC',
                          }}>
                            {u.role === 'superadmin' ? 'Super Admin' : 'Admin'}
                          </span>
                        </td>
                        <td style={{ color: '#6B7280', fontSize: '0.8125rem' }}>
                          {u.lastLogin ? new Date(u.lastLogin).toLocaleString('en-IN') : 'Never'}
                        </td>
                        <td>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                            whiteSpace: 'nowrap',
                            background: u.isActive !== false ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                            border: u.isActive !== false ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
                            color: u.isActive !== false ? '#34D399' : '#F87171'
                          }}>
                            {u.isActive !== false ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', alignItems: 'center' }}>
                            
                            {/* Edit Button */}
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => openEdit(u)}
                              title="Edit user details & password"
                              style={{ padding: '0.35rem 0.65rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#38BDF8', borderColor: 'rgba(56,189,248,0.3)' }}
                            >
                              <i className="fa-solid fa-pen-to-square" />
                              Edit
                            </button>

                            {/* Quick Enable/Disable Button */}
                            <button
                              type="button"
                              className="btn-ghost"
                              disabled={isSelf && u.isActive !== false}
                              onClick={() => toggleStatus(u)}
                              title={isSelf ? 'You cannot disable your own account' : u.isActive !== false ? 'Disable account' : 'Enable account'}
                              style={{
                                padding: '0.35rem 0.65rem',
                                fontSize: '0.8rem',
                                opacity: isSelf && u.isActive !== false ? 0.35 : 1,
                                cursor: isSelf && u.isActive !== false ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {u.isActive !== false ? 'Disable' : 'Enable'}
                            </button>

                            {/* Delete Button */}
                            <button
                              type="button"
                              className="btn-ghost"
                              disabled={isSelf}
                              onClick={() => setUserToDelete(u)}
                              title={isSelf ? 'You cannot delete your own account' : 'Delete administrator'}
                              style={{
                                padding: '0.35rem 0.65rem',
                                fontSize: '0.8rem',
                                color: isSelf ? '#6B7280' : '#F87171',
                                borderColor: isSelf ? 'rgba(255,255,255,0.06)' : 'rgba(239, 68, 68, 0.3)',
                                opacity: isSelf ? 0.35 : 1,
                                cursor: isSelf ? 'not-allowed' : 'pointer',
                              }}
                            >
                              <i className="fa-solid fa-trash" />
                            </button>

                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Add Administrator Modal ──────────────────────── */}
        {showAddModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !creating) setShowAddModal(false)
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9998,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
              background: 'rgba(5, 3, 15, 0.82)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              style={{
                width: '100%',
                maxWidth: '480px',
                background: 'linear-gradient(145deg, rgba(25, 20, 48, 0.98), rgba(14, 11, 30, 0.98))',
                border: '1px solid rgba(200, 169, 81, 0.3)',
                borderRadius: '1.25rem',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
                overflow: 'hidden',
              }}
            >
              {/* Modal Header */}
              <div style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '50%',
                    background: 'rgba(200, 169, 81, 0.12)',
                    border: '1px solid rgba(200, 169, 81, 0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#C8A951',
                  }}>
                    <i className="fa-solid fa-user-plus" />
                  </div>
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-family-display)', fontSize: '1.1rem', color: '#F1EFE7', fontWeight: 700, margin: 0 }}>
                      Add Administrator
                    </h3>
                    <small style={{ color: '#9CA3AF' }}>Create a new staff login account</small>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => !creating && setShowAddModal(false)}
                  disabled={creating}
                  style={{
                    background: 'none', border: 'none', color: '#6B7280',
                    cursor: 'pointer', fontSize: '1.1rem', padding: '0.25rem',
                  }}
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleCreate} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                    Full Name *
                  </label>
                  <input
                    className="form-input"
                    required
                    type="text"
                    placeholder="e.g. Rahul Sharma"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                  />
                </div>

                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                    Email Address *
                  </label>
                  <input
                    className="form-input"
                    required
                    type="email"
                    placeholder="e.g. rahul@example.com"
                    value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                    Password *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="form-input"
                      required
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Min. 6 characters"
                      value={form.password}
                      onChange={e => setForm({ ...form, password: e.target.value })}
                      style={{ paddingRight: '2.5rem', width: '100%' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(v => !v)}
                      style={{
                        position: 'absolute',
                        right: '0.75rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: showPassword ? '#C8A951' : '#9CA3AF',
                        cursor: 'pointer',
                        padding: '0.25rem',
                        fontSize: '0.9rem',
                      }}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <i className={showPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'} />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                    Role *
                  </label>
                  <select
                    className="form-select"
                    value={form.role}
                    onChange={e => setForm({ ...form, role: e.target.value })}
                  >
                    <option value="admin">Admin</option>
                    <option value="superadmin">Super Admin</option>
                  </select>
                </div>

                {/* Modal Footer */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowAddModal(false)}
                    disabled={creating}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={creating}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    {creating && <i className="fa-solid fa-spinner fa-spin" />}
                    {creating ? 'Adding Administrator...' : 'Add Administrator'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── Edit User Modal ──────────────────────────────── */}
        {editingUser && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget && !updating) setEditingUser(null)
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9998,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.25rem',
              background: 'rgba(5, 3, 15, 0.82)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              style={{
                width: '100%',
                maxWidth: '480px',
                background: 'linear-gradient(145deg, rgba(25, 20, 48, 0.98), rgba(14, 11, 30, 0.98))',
                border: '1px solid rgba(200, 169, 81, 0.3)',
                borderRadius: '1.25rem',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
                overflow: 'hidden',
              }}
            >
              {/* Modal Header */}
              <div style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '50%',
                    background: 'rgba(56, 189, 248, 0.12)',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#38BDF8',
                  }}>
                    <i className="fa-solid fa-user-pen" />
                  </div>
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-family-display)', fontSize: '1.1rem', color: '#F1EFE7', fontWeight: 700, margin: 0 }}>
                      Edit Administrator
                    </h3>
                    <small style={{ color: '#9CA3AF' }}>{editingUser.email}</small>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => !updating && setEditingUser(null)}
                  disabled={updating}
                  style={{
                    background: 'none', border: 'none', color: '#6B7280',
                    cursor: 'pointer', fontSize: '1.1rem', padding: '0.25rem',
                  }}
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleUpdate} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                
                {/* Full Name */}
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                    Full Name *
                  </label>
                  <input
                    className="form-input"
                    required
                    type="text"
                    value={editForm.name}
                    onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                    Email Address *
                  </label>
                  <input
                    className="form-input"
                    required
                    type="email"
                    value={editForm.email}
                    onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>

                {/* Role & Status */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                      Role
                    </label>
                    <select
                      className="form-select"
                      value={editForm.role}
                      onChange={e => setEditForm({ ...editForm, role: e.target.value })}
                    >
                      <option value="admin">Admin</option>
                      <option value="superadmin">Super Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                      Account Status
                    </label>
                    {editingUser._id === currentUser?._id ? (
                      <div style={{
                        padding: '0.75rem 1rem',
                        background: 'rgba(255, 255, 255, 0.04)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '0.625rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}>
                        <span style={{ color: '#34D399', fontWeight: 600, fontSize: '0.875rem' }}>Active</span>
                        <span style={{ color: '#6B7280', fontSize: '0.72rem' }}>(Current User)</span>
                      </div>
                    ) : (
                      <select
                        className="form-select"
                        value={editForm.isActive ? 'active' : 'disabled'}
                        onChange={e => setEditForm({ ...editForm, isActive: e.target.value === 'active' })}
                      >
                        <option value="active">Active</option>
                        <option value="disabled">Disabled</option>
                      </select>
                    )}
                  </div>
                </div>

                {/* Optional Password Reset */}
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '0.35rem', color: '#F1EFE7' }}>
                    Reset Password <span style={{ color: '#9CA3AF', fontWeight: 400 }}>(leave blank to keep current)</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="form-input"
                      type={showEditPassword ? 'text' : 'password'}
                      placeholder="Enter new password to reset"
                      value={editForm.password}
                      onChange={e => setEditForm({ ...editForm, password: e.target.value })}
                      style={{ paddingRight: '2.5rem', width: '100%' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPassword(v => !v)}
                      style={{
                        position: 'absolute',
                        right: '0.75rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: showEditPassword ? '#C8A951' : '#9CA3AF',
                        cursor: 'pointer',
                        padding: '0.25rem',
                        fontSize: '0.9rem',
                      }}
                      title={showEditPassword ? 'Hide password' : 'Show password'}
                    >
                      <i className={showEditPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'} />
                    </button>
                  </div>
                </div>

                {/* Modal Footer */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setEditingUser(null)}
                    disabled={updating}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={updating}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                  >
                    {updating && <i className="fa-solid fa-spinner fa-spin" />}
                    {updating ? 'Saving Changes...' : 'Save Changes'}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

        {/* ── Delete Confirmation Modal ────────────────────── */}
        <ConfirmModal
          isOpen={Boolean(userToDelete)}
          onClose={() => !deleting && setUserToDelete(null)}
          onConfirm={confirmDelete}
          title="Delete Administrator"
          message={`Are you sure you want to permanently delete administrator "${userToDelete?.name}" (${userToDelete?.email})? This action cannot be undone.`}
          confirmText="Delete Administrator"
          cancelText="Keep Account"
          variant="danger"
          isLoading={deleting}
        />

      </div>
    </AdminLayout>
  )
}

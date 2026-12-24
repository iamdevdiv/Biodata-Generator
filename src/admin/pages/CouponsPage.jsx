import { useEffect, useState, useMemo } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAdminAuth } from '../context/AdminAuthContext'
import useToast from '../../hooks/useToast'
import AutoMarquee from '../../components/AutoMarquee'

export default function CouponsPage() {
  const { apiCall } = useAdminAuth()
  const { toast } = useToast()
  const [coupons, setCoupons] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  // Modal State
  const [showModal, setShowModal] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [saving, setSaving] = useState(false)
  const [copiedCode, setCopiedCode] = useState(null)

  const initialForm = {
    code: '',
    description: '',
    discountType: 'flat',
    discountValue: '',
    minOrderAmount: '',
    maxUses: '',
    expiresAt: '',
    isActive: true,
  }
  const [form, setForm] = useState(initialForm)

  const loadCoupons = async () => {
    setLoading(true)
    try {
      const data = await apiCall('/coupons')
      setCoupons(data.coupons || [])
    } catch (err) {
      toast.error(err.message || 'Failed to load coupons')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCoupons()
  }, [])

  const openCreateModal = () => {
    setEditingCoupon(null)
    setForm(initialForm)
    setShowModal(true)
  }

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon)
    setForm({
      code: coupon.code,
      description: coupon.description || '',
      discountType: coupon.discountType || 'flat',
      discountValue: coupon.discountValue || '',
      minOrderAmount: coupon.minOrderAmount || '',
      maxUses: coupon.maxUses || '',
      expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().split('T')[0] : '',
      isActive: coupon.isActive ?? true,
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)

    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : 0,
      maxUses: form.maxUses ? Number(form.maxUses) : null,
      expiresAt: form.expiresAt ? new Date(form.expiresAt) : null,
      isActive: Boolean(form.isActive),
    }

    try {
      if (editingCoupon) {
        await apiCall(`/coupons/${editingCoupon._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        toast.success(`Coupon "${payload.code}" updated successfully!`)
      } else {
        await apiCall('/coupons', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        toast.success(`Coupon "${payload.code}" created successfully!`)
      }
      setShowModal(false)
      loadCoupons()
    } catch (err) {
      toast.error(err.message || 'Failed to save coupon')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (coupon) => {
    try {
      await apiCall(`/coupons/${coupon._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !coupon.isActive }),
      })
      toast.success(`Coupon "${coupon.code}" is now ${!coupon.isActive ? 'active' : 'disabled'}.`)
      loadCoupons()
    } catch (err) {
      toast.error(err.message || 'Failed to update coupon status')
    }
  }

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Are you sure you want to delete coupon "${coupon.code}"?`)) return
    try {
      await apiCall(`/coupons/${coupon._id}`, { method: 'DELETE' })
      toast.success(`Coupon "${coupon.code}" deleted.`)
      loadCoupons()
    } catch (err) {
      toast.error(err.message || 'Failed to delete coupon')
    }
  }

  const copyToClipboard = (code) => {
    navigator.clipboard?.writeText(code)
    setCopiedCode(code)
    toast.success(`Coupon code "${code}" copied to clipboard!`)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  // Filtered list & Stats
  const filteredCoupons = useMemo(() => {
    return coupons.filter(c => {
      const matchSearch =
        c.code.toLowerCase().includes(search.toLowerCase()) ||
        (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
      
      const isExpired = c.expiresAt && new Date(c.expiresAt) < new Date()
      if (statusFilter === 'active') return matchSearch && c.isActive && !isExpired
      if (statusFilter === 'inactive') return matchSearch && !c.isActive
      if (statusFilter === 'expired') return matchSearch && isExpired
      return matchSearch
    })
  }, [coupons, search, statusFilter])

  const stats = useMemo(() => {
    const total = coupons.length
    const active = coupons.filter(c => c.isActive && (!c.expiresAt || new Date(c.expiresAt) >= new Date())).length
    const totalRedemptions = coupons.reduce((acc, c) => acc + (c.usedCount || 0), 0)
    return { total, active, totalRedemptions }
  }, [coupons])

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem', maxWidth: '1120px' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.375rem', color: '#F1EFE7', margin: 0 }}>
              Coupons &amp; Discounts
            </h1>
            <p style={{ color: '#6B7280', fontSize: '0.875rem', marginTop: '0.25rem' }}>
              Create and manage promotional discount codes for your customers.
            </p>
          </div>

          <button
            className="btn-primary"
            onClick={openCreateModal}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.625rem 1.25rem', fontSize: '0.875rem' }}
          >
            <i className="fa-solid fa-plus" /> Create Coupon
          </button>
        </div>

        {/* Stats Summary Cards */}
        <div className="admin-stat-grid" style={{ marginBottom: '1.75rem' }}>
          <div className="glass-card" style={{ padding: '1.25rem', minWidth: 0 }}>
            <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.35rem', overflow: 'hidden' }}>
              <AutoMarquee>Total Coupons</AutoMarquee>
            </div>
            <div style={{ color: '#F1EFE7', fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
              <AutoMarquee>{stats.total}</AutoMarquee>
            </div>
          </div>
          <div className="glass-card" style={{ padding: '1.25rem', minWidth: 0 }}>
            <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.35rem', overflow: 'hidden' }}>
              <AutoMarquee>Active Coupons</AutoMarquee>
            </div>
            <div style={{ color: '#34D399', fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
              <AutoMarquee>{stats.active}</AutoMarquee>
            </div>
          </div>
          <div className="glass-card" style={{ padding: '1.25rem', minWidth: 0 }}>
            <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.35rem', overflow: 'hidden' }}>
              <AutoMarquee>Total Redemptions</AutoMarquee>
            </div>
            <div style={{ color: '#C8A951', fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
              <AutoMarquee>{stats.totalRedemptions}</AutoMarquee>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <input
            className="form-input"
            style={{ flex: '1 1 240px', minWidth: '180px' }}
            placeholder="Search code or description..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="form-input"
            style={{ flex: '1 1 160px', minWidth: '140px' }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Disabled</option>
            <option value="expired">Expired</option>
          </select>
        </div>

        {/* Coupons Table */}
        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  {['Code', 'Discount', 'Min Order', 'Usage', 'Expiry', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{
                      padding: '0.75rem 1rem',
                      textAlign: h === 'Actions' ? 'right' : 'left',
                      color: '#6B7280',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      whiteSpace: 'nowrap',
                    }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '3rem', textAlign: 'center', color: '#6B7280' }}>
                      <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.5rem', color: '#C8A951' }} />
                      Loading coupons...
                    </td>
                  </tr>
                ) : filteredCoupons.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '3.5rem', textAlign: 'center', color: '#6B7280' }}>
                      <div style={{ fontSize: '1.75rem', marginBottom: '0.5rem', opacity: 0.5 }}>🏷️</div>
                      <div style={{ fontWeight: 600, color: '#9CA3AF' }}>No coupons found</div>
                      <div style={{ fontSize: '0.8125rem', marginTop: '0.25rem' }}>
                        {search || statusFilter !== 'all' ? 'Try adjusting your search or filters.' : 'Click "Create Coupon" above to add your first discount code.'}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredCoupons.map(coupon => {
                    const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date()
                    const isMaxedOut = coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses

                    return (
                      <tr
                        key={coupon._id}
                        style={{
                          borderBottom: '1px solid rgba(255,255,255,0.04)',
                          transition: 'background 0.15s',
                        }}
                      >
                        {/* Code & Description */}
                        <td style={{ padding: '0.875rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <span style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: '0.9375rem',
                              color: '#C8A951',
                              background: 'rgba(200,169,81,0.1)',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '4px',
                              border: '1px solid rgba(200,169,81,0.25)',
                              letterSpacing: '0.05em',
                            }}>
                              {coupon.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(coupon.code)}
                              style={{
                                background: 'none',
                                border: 'none',
                                color: copiedCode === coupon.code ? '#34D399' : '#6B7280',
                                cursor: 'pointer',
                                padding: '0.2rem',
                                fontSize: '0.8rem',
                              }}
                              title="Copy code"
                            >
                              <i className={copiedCode === coupon.code ? "fa-solid fa-check" : "fa-regular fa-copy"} />
                            </button>
                          </div>
                          {coupon.description && (
                            <div style={{ color: '#9CA3AF', fontSize: '0.78rem', marginTop: '0.2rem' }}>
                              {coupon.description}
                            </div>
                          )}
                        </td>

                        {/* Discount */}
                        <td style={{ padding: '0.875rem 1rem' }}>
                          <span style={{
                            color: '#34D399',
                            fontWeight: 700,
                            fontSize: '0.9375rem',
                          }}>
                            {coupon.discountType === 'percent' ? `${coupon.discountValue}% OFF` : `₹${coupon.discountValue} OFF`}
                          </span>
                          <div style={{ color: '#6B7280', fontSize: '0.72rem', textTransform: 'capitalize' }}>
                            {coupon.discountType === 'percent' ? 'Percentage discount' : 'Flat discount'}
                          </div>
                        </td>

                        {/* Min Order */}
                        <td style={{ padding: '0.875rem 1rem', color: '#D1D5DB', fontSize: '0.85rem' }}>
                          {coupon.minOrderAmount ? `₹${coupon.minOrderAmount}` : 'No minimum'}
                        </td>

                        {/* Usage Progress */}
                        <td style={{ padding: '0.875rem 1rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: '#F1EFE7' }}>
                            <span style={{ fontWeight: 600 }}>{coupon.usedCount || 0}</span>
                            <span style={{ color: '#6B7280' }}>/ {coupon.maxUses ? coupon.maxUses : '∞'}</span>
                          </div>
                          {coupon.maxUses && (
                            <div style={{
                              width: '70px',
                              height: '4px',
                              background: 'rgba(255,255,255,0.08)',
                              borderRadius: '2px',
                              marginTop: '0.3rem',
                              overflow: 'hidden',
                            }}>
                              <div style={{
                                height: '100%',
                                width: `${Math.min(100, ((coupon.usedCount || 0) / coupon.maxUses) * 100)}%`,
                                background: isMaxedOut ? '#F87171' : '#34D399',
                              }} />
                            </div>
                          )}
                        </td>

                        {/* Expiry */}
                        <td style={{ padding: '0.875rem 1rem', fontSize: '0.8125rem' }}>
                          {coupon.expiresAt ? (
                            <div>
                              <span style={{ color: isExpired ? '#F87171' : '#D1D5DB' }}>
                                {new Date(coupon.expiresAt).toLocaleDateString('en-IN')}
                              </span>
                              {isExpired && (
                                <div style={{ color: '#F87171', fontSize: '0.7rem', fontWeight: 600 }}>
                                  Expired
                                </div>
                              )}
                            </div>
                          ) : (
                            <span style={{ color: '#6B7280' }}>Never</span>
                          )}
                        </td>

                        {/* Status */}
                        <td style={{ padding: '0.875rem 1rem' }}>
                          <span style={{
                            fontSize: '0.75rem',
                            padding: '0.2rem 0.55rem',
                            borderRadius: '4px',
                            fontWeight: 600,
                            background: !coupon.isActive ? 'rgba(248,113,113,0.12)' : isExpired ? 'rgba(245,158,11,0.12)' : 'rgba(52,211,153,0.12)',
                            color: !coupon.isActive ? '#F87171' : isExpired ? '#F59E0B' : '#34D399',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                          }}>
                            <i className={!coupon.isActive ? "fa-solid fa-ban" : isExpired ? "fa-solid fa-clock" : "fa-solid fa-circle-check"} style={{ fontSize: '0.7rem' }} />
                            {!coupon.isActive ? 'Disabled' : isExpired ? 'Expired' : 'Active'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '0.875rem 1rem', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={() => handleToggle(coupon)}
                              className="btn-ghost"
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                              title={coupon.isActive ? 'Disable coupon' : 'Enable coupon'}
                            >
                              {coupon.isActive ? 'Disable' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(coupon)}
                              className="btn-ghost"
                              style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem', color: '#C8A951' }}
                              title="Edit coupon"
                            >
                              <i className="fa-solid fa-pen" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(coupon)}
                              className="btn-ghost"
                              style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem', color: '#F87171' }}
                              title="Delete coupon"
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

        {/* Create / Edit Modal */}
        {showModal && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1.5rem',
          }}>
            <div className="glass-card" style={{
              maxWidth: '520px',
              width: '100%',
              padding: '1.75rem',
              borderRadius: '0.85rem',
              border: '1px solid rgba(200,169,81,0.3)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h2 style={{ fontFamily: 'var(--font-family-display)', color: '#F1EFE7', fontSize: '1.2rem', margin: 0 }}>
                  {editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create New Coupon'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ background: 'none', border: 'none', color: '#9CA3AF', fontSize: '1.25rem', cursor: 'pointer' }}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Code */}
                <div>
                  <label className="form-label">Coupon Code *</label>
                  <input
                    className="form-input"
                    required
                    placeholder="e.g. WEDDING50, FESTIVE10"
                    value={form.code}
                    onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    style={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: '0.05em' }}
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="form-label">Description (Optional)</label>
                  <input
                    className="form-input"
                    placeholder="e.g. 50 Rs discount for wedding season"
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                  />
                </div>

                {/* Discount Type & Value Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="form-label">Discount Type *</label>
                    <select
                      className="form-input"
                      value={form.discountType}
                      onChange={e => setForm({ ...form, discountType: e.target.value })}
                    >
                      <option value="flat">Flat ₹ (Rupees)</option>
                      <option value="percent">Percentage %</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Discount Value *</label>
                    <input
                      className="form-input"
                      required
                      type="number"
                      min="1"
                      placeholder={form.discountType === 'percent' ? 'e.g. 20' : 'e.g. 50'}
                      value={form.discountValue}
                      onChange={e => setForm({ ...form, discountValue: e.target.value })}
                    />
                  </div>
                </div>

                {/* Min Order & Max Uses */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="form-label">Min Order (₹)</label>
                    <input
                      className="form-input"
                      type="number"
                      min="0"
                      placeholder="0 (No minimum)"
                      value={form.minOrderAmount}
                      onChange={e => setForm({ ...form, minOrderAmount: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="form-label">Max Uses Limit</label>
                    <input
                      className="form-input"
                      type="number"
                      min="1"
                      placeholder="Leave blank for ∞"
                      value={form.maxUses}
                      onChange={e => setForm({ ...form, maxUses: e.target.value })}
                    />
                  </div>
                </div>

                {/* Expiry Date */}
                <div>
                  <label className="form-label">Expiration Date (Optional)</label>
                  <input
                    className="form-input"
                    type="date"
                    value={form.expiresAt}
                    onChange={e => setForm({ ...form, expiresAt: e.target.value })}
                  />
                </div>

                {/* Active Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.25rem' }}>
                  <input
                    id="coupon-active-checkbox"
                    type="checkbox"
                    checked={form.isActive}
                    onChange={e => setForm({ ...form, isActive: e.target.checked })}
                    style={{ width: '16px', height: '16px', accentColor: '#C8A951', cursor: 'pointer' }}
                  />
                  <label htmlFor="coupon-active-checkbox" style={{ color: '#F1EFE7', fontSize: '0.875rem', cursor: 'pointer' }}>
                    Enable this coupon immediately
                  </label>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowModal(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : editingCoupon ? 'Update Coupon' : 'Create Coupon'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  )
}

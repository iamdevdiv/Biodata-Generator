import { useEffect, useState, useMemo } from 'react'
import { useAdminAuth } from '../context/AdminAuthContext'
import AdminLayout from '../components/AdminLayout'
import useToast from '../../hooks/useToast'
import { isValidMobile, isValidEmail, normalizeMobile } from '../../utils/validation'
import AutoMarquee from '../../components/AutoMarquee'

export default function ReferralsPage() {
  const { apiCall } = useAdminAuth()
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState('payouts') // 'payouts' | 'accounts'
  const [refs, setRefs] = useState([])
  const [payouts, setPayouts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [payoutStatusFilter, setPayoutStatusFilter] = useState('pending') // 'all' | 'pending' | 'paid' | 'rejected'
  const [copiedCode, setCopiedCode] = useState(null)
  const [copiedUpi, setCopiedUpi] = useState(null)

  // Create / Edit Modal State
  const [showModal, setShowModal] = useState(false)
  const [editingRef, setEditingRef] = useState(null)
  const [saving, setSaving] = useState(false)

  // Delete Confirm Modal State
  const [deletingRef, setDeletingRef] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Manual Payout Mark Paid Modal State
  const [payingTarget, setPayingTarget] = useState(null) // { referralId, payoutIndex, amount, upiId, ownerName }
  const [utrNumber, setUtrNumber] = useState('')
  const [payoutNotes, setPayoutNotes] = useState('Manually transferred via UPI')
  const [processingPayout, setProcessingPayout] = useState(false)

  // Reject Payout Modal State
  const [rejectingTarget, setRejectingTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('Invalid UPI ID / Account not found')
  const [processingReject, setProcessingReject] = useState(false)

  const initialForm = {
    code: '',
    ownerName: '',
    ownerPhone: '',
    ownerEmail: '',
  }
  const [form, setForm] = useState(initialForm)

  const loadData = async () => {
    setLoading(true)
    try {
      const [refsRes, payoutsRes] = await Promise.all([
        apiCall('/referral'),
        apiCall('/referral/payouts'),
      ])
      setRefs(refsRes.referrals || [])
      setPayouts(payoutsRes.payouts || [])
    } catch (err) {
      toast.error(err.message || 'Failed to load referral data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const openCreateModal = () => {
    setEditingRef(null)
    setForm(initialForm)
    setShowModal(true)
  }

  const openEditModal = (ref) => {
    setEditingRef(ref)
    setForm({
      code: ref.code,
      ownerName: ref.ownerName || '',
      ownerPhone: ref.ownerPhone || '',
      ownerEmail: ref.ownerEmail || '',
    })
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()

    if (!form.code || !form.code.trim()) {
      toast.error('Referral code is required.')
      return
    }
    const cleanCode = form.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
    if (cleanCode.length < 3) {
      toast.error('Referral code must be at least 3 characters.')
      return
    }
    if (!form.ownerName || !form.ownerName.trim()) {
      toast.error('Owner Full Name is required.')
      return
    }
    if (!form.ownerPhone || !form.ownerPhone.trim()) {
      toast.error('Owner Phone Number is required.')
      return
    }
    if (!isValidMobile(form.ownerPhone)) {
      toast.error('Please enter a valid mobile number.')
      return
    }
    if (form.ownerEmail && !isValidEmail(form.ownerEmail)) {
      toast.error('Please enter a valid email address.')
      return
    }

    setSaving(true)
    const payload = {
      code: cleanCode,
      ownerName: form.ownerName.trim(),
      ownerPhone: normalizeMobile(form.ownerPhone),
      ownerEmail: form.ownerEmail ? form.ownerEmail.trim().toLowerCase() : '',
    }

    try {
      if (editingRef) {
        await apiCall(`/referral/${editingRef._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        toast.success(`Referral code "${payload.code}" updated successfully!`)
      } else {
        await apiCall('/referral', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        toast.success(`Custom referral code "${payload.code}" created successfully!`)
      }
      setShowModal(false)
      loadData()
    } catch (err) {
      toast.error(err.message || 'Failed to save referral code')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingRef) return
    setDeleting(true)
    try {
      await apiCall(`/referral/${deletingRef._id}`, { method: 'DELETE' })
      toast.success(`Referral code "${deletingRef.code}" deleted successfully!`)
      setDeletingRef(null)
      loadData()
    } catch (err) {
      toast.error(err.message || 'Failed to delete referral code')
    } finally {
      setDeleting(false)
    }
  }

  const copyCode = (code) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(code)
    toast.success(`Referral code "${code}" copied!`)
    setTimeout(() => setCopiedCode(null), 2500)
  }

  const copyUpi = (upiId) => {
    if (!upiId) return
    navigator.clipboard.writeText(upiId)
    setCopiedUpi(upiId)
    toast.success(`UPI ID "${upiId}" copied to clipboard!`)
    setTimeout(() => setCopiedUpi(null), 2500)
  }

  const openMarkPaidModal = (target) => {
    setPayingTarget(target)
    setUtrNumber('')
    setPayoutNotes('Manually transferred via UPI')
  }

  const handleConfirmMarkPaid = async (e) => {
    e.preventDefault()
    if (!payingTarget) return
    setProcessingPayout(true)
    try {
      const res = await apiCall(`/referral/payout/manual/${payingTarget.referralId}/${payingTarget.payoutIndex}`, {
        method: 'POST',
        body: JSON.stringify({
          utrNumber: utrNumber.trim(),
          notes: payoutNotes.trim(),
        }),
      })
      toast.success(res.message || `Payout of ₹${payingTarget.amount} marked as Paid!`)
      setPayingTarget(null)
      loadData()
    } catch (err) {
      toast.error(err.message || 'Failed to update payout status')
    } finally {
      setProcessingPayout(false)
    }
  }

  const openRejectModal = (target) => {
    setRejectingTarget(target)
    setRejectReason('Invalid UPI ID / Account not found')
  }

  const handleConfirmReject = async (e) => {
    e.preventDefault()
    if (!rejectingTarget) return
    setProcessingReject(true)
    try {
      const res = await apiCall(`/referral/payout/reject/${rejectingTarget.referralId}/${rejectingTarget.payoutIndex}`, {
        method: 'POST',
        body: JSON.stringify({
          reason: rejectReason.trim(),
        }),
      })
      toast.success(res.message || 'Payout request rejected.')
      setRejectingTarget(null)
      loadData()
    } catch (err) {
      toast.error(err.message || 'Failed to reject payout')
    } finally {
      setProcessingReject(false)
    }
  }

  // Filtered referrals list
  const filteredRefs = useMemo(() => {
    if (!search.trim()) return refs
    const q = search.toLowerCase().trim()
    return refs.filter(
      (r) =>
        r.code?.toLowerCase().includes(q) ||
        r.ownerName?.toLowerCase().includes(q) ||
        r.ownerPhone?.includes(q) ||
        r.ownerEmail?.toLowerCase().includes(q)
    )
  }, [refs, search])

  // Filtered payouts list
  const filteredPayouts = useMemo(() => {
    return payouts.filter((p) => {
      // Status filter
      if (payoutStatusFilter !== 'all' && p.status !== payoutStatusFilter) return false
      // Search filter
      if (!search.trim()) return true
      const q = search.toLowerCase().trim()
      return (
        p.ownerName?.toLowerCase().includes(q) ||
        p.referralCode?.toLowerCase().includes(q) ||
        p.upiId?.toLowerCase().includes(q) ||
        p.ownerPhone?.includes(q) ||
        p.utrNumber?.toLowerCase().includes(q)
      )
    })
  }, [payouts, search, payoutStatusFilter])

  const pendingPayoutsCount = payouts.filter((p) => p.status === 'pending').length
  const totalReferrals = refs.length
  const totalEarnedAll = refs.reduce((sum, r) => sum + (r.totalEarned || 0), 0)
  const totalPaidAll = refs.reduce((sum, r) => sum + (r.paidAmount || 0), 0)
  const totalPendingPayoutAll = payouts
    .filter((p) => p.status === 'pending')
    .reduce((sum, p) => sum + (p.amount || 0), 0)

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem' }}>
        
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-family-display)',
                fontWeight: 700,
                fontSize: '1.375rem',
                color: '#F1EFE7',
                marginBottom: '0.25rem',
              }}
            >
              <i className="fa-solid fa-share-nodes" style={{ color: '#C8A951', marginRight: '0.5rem' }} />
              Referrals & Manual UPI Payouts
            </h1>
            <p style={{ color: '#9CA3AF', fontSize: '0.875rem', margin: 0 }}>
              View withdrawal requests, copy customer UPI IDs for manual transfers, and manage referral discount codes.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button
              onClick={openCreateModal}
              className="btn-primary"
              style={{ fontSize: '0.875rem', padding: '0.6rem 1.2rem', gap: '0.5rem' }}
            >
              <i className="fa-solid fa-plus" /> Create Custom Code
            </button>
          </div>
        </div>

        {/* Overview Stats Cards */}
        <div className="admin-stat-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="glass-card" style={{ padding: '1rem 1.25rem', minWidth: 0 }}>
            <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', overflow: 'hidden' }}>
              <AutoMarquee>Pending Payout Requests</AutoMarquee>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#F59E0B', fontFamily: 'var(--font-family-display)' }}>
              <AutoMarquee>₹{totalPendingPayoutAll} ({pendingPayoutsCount})</AutoMarquee>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '1rem 1.25rem', minWidth: 0 }}>
            <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', overflow: 'hidden' }}>
              <AutoMarquee>Total Paid Out</AutoMarquee>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#34D399', fontFamily: 'var(--font-family-display)' }}>
              <AutoMarquee>₹{totalPaidAll}</AutoMarquee>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '1rem 1.25rem', minWidth: 0 }}>
            <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', overflow: 'hidden' }}>
              <AutoMarquee>Total Earnings Generated</AutoMarquee>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#F1EFE7', fontFamily: 'var(--font-family-display)' }}>
              <AutoMarquee>₹{totalEarnedAll}</AutoMarquee>
            </div>
          </div>

          <div className="glass-card" style={{ padding: '1rem 1.25rem', minWidth: 0 }}>
            <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', overflow: 'hidden' }}>
              <AutoMarquee>Active Referrers</AutoMarquee>
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#7DD3FC', fontFamily: 'var(--font-family-display)' }}>
              <AutoMarquee>{totalReferrals}</AutoMarquee>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', borderBottom: '1px solid rgba(200, 169, 81, 0.2)', paddingBottom: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setActiveTab('payouts')}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeTab === 'payouts' ? '#C8A951' : '#9CA3AF',
              borderBottom: activeTab === 'payouts' ? '2px solid #C8A951' : '2px solid transparent',
              padding: '0.5rem 1rem',
              fontWeight: 700,
              fontSize: '0.9375rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <i className="fa-solid fa-money-bill-transfer" /> Payout Requests
            {pendingPayoutsCount > 0 && (
              <span
                style={{
                  background: 'rgba(245, 158, 11, 0.2)',
                  color: '#F59E0B',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '10px',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                }}
              >
                {pendingPayoutsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('accounts')}
            style={{
              background: 'transparent',
              border: 'none',
              color: activeTab === 'accounts' ? '#C8A951' : '#9CA3AF',
              borderBottom: activeTab === 'accounts' ? '2px solid #C8A951' : '2px solid transparent',
              padding: '0.5rem 1rem',
              fontWeight: 700,
              fontSize: '0.9375rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
            }}
          >
            <i className="fa-solid fa-users" /> Referral Accounts ({refs.length})
          </button>
        </div>

        {/* ── TAB 1: PAYOUT REQUESTS ──────────────────────────────── */}
        {activeTab === 'payouts' && (
          <div>
            {/* Search & Status Filter Controls */}
            <div style={{ marginBottom: '1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                <i
                  className="fa-solid fa-magnifying-glass"
                  style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#6B7280' }}
                />
                <input
                  className="form-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, UPI ID, phone, or referral code..."
                  style={{ paddingLeft: '2.4rem' }}
                />
              </div>

              {/* Status Filter Chips */}
              <div style={{ display: 'flex', gap: '0.4rem', background: 'rgba(255,255,255,0.03)', padding: '0.25rem', borderRadius: '0.5rem', border: '1px solid rgba(255,255,255,0.06)' }}>
                {[
                  { id: 'pending', label: 'Pending' },
                  { id: 'paid', label: 'Paid' },
                  { id: 'rejected', label: 'Rejected' },
                  { id: 'all', label: 'All Requests' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPayoutStatusFilter(f.id)}
                    style={{
                      background: payoutStatusFilter === f.id ? 'rgba(200, 169, 81, 0.2)' : 'transparent',
                      color: payoutStatusFilter === f.id ? '#C8A951' : '#9CA3AF',
                      border: payoutStatusFilter === f.id ? '1px solid rgba(200, 169, 81, 0.4)' : '1px solid transparent',
                      borderRadius: '0.375rem',
                      padding: '0.35rem 0.75rem',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Payout Cards / List */}
            {loading ? (
              <div style={{ textAlign: 'center', color: '#6B7280', padding: '4rem' }}>
                <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#C8A951' }} />
              </div>
            ) : filteredPayouts.length === 0 ? (
              <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: '#6B7280' }}>
                <i className="fa-solid fa-hand-holding-dollar" style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.4 }} />
                <p style={{ margin: 0, fontSize: '0.9375rem', color: '#9CA3AF' }}>
                  {payoutStatusFilter === 'pending'
                    ? 'No pending payout requests at this time.'
                    : 'No payout requests match your search or filter.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {filteredPayouts.map((p, idx) => (
                  <div
                    key={`${p.referralId}-${p.payoutIndex}-${idx}`}
                    className="glass-card"
                    style={{
                      padding: '1.25rem 1.5rem',
                      borderLeft: p.status === 'pending' ? '4px solid #F59E0B' : p.status === 'paid' ? '4px solid #34D399' : '4px solid #F87171',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                      
                      {/* Left: User & UPI Info */}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#34D399', fontFamily: 'var(--font-family-display)' }}>
                            ₹{p.amount}
                          </span>

                          <span
                            style={{
                              fontSize: '0.75rem',
                              padding: '0.15rem 0.55rem',
                              borderRadius: '4px',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              letterSpacing: '0.04em',
                              background:
                                p.status === 'paid'
                                  ? 'rgba(52, 211, 153, 0.12)'
                                  : p.status === 'pending'
                                  ? 'rgba(245, 158, 11, 0.15)'
                                  : 'rgba(248, 113, 113, 0.15)',
                              color:
                                p.status === 'paid' ? '#34D399' : p.status === 'pending' ? '#F59E0B' : '#F87171',
                              border:
                                p.status === 'paid'
                                  ? '1px solid rgba(52, 211, 153, 0.3)'
                                  : p.status === 'pending'
                                  ? '1px solid rgba(245, 158, 11, 0.35)'
                                  : '1px solid rgba(248, 113, 113, 0.35)',
                            }}
                          >
                            {p.status === 'paid' ? 'Paid' : p.status === 'pending' ? 'Pending Approval' : p.status}
                          </span>

                          <span style={{ color: '#6B7280', fontSize: '0.78rem' }}>
                            Requested: {p.requestedAt ? new Date(p.requestedAt).toLocaleString('en-IN') : '—'}
                          </span>
                        </div>

                        {/* Referrer info */}
                        <div style={{ color: '#D1D5DB', fontSize: '0.875rem', marginBottom: '0.65rem' }}>
                          <strong style={{ color: '#F1EFE7' }}>{p.ownerName}</strong>
                          <span style={{ color: '#6B7280', margin: '0 0.4rem' }}>•</span>
                          <span style={{ fontFamily: 'monospace', color: '#C8A951', fontWeight: 600 }}>Code: {p.referralCode}</span>
                          <span style={{ color: '#6B7280', margin: '0 0.4rem' }}>•</span>
                          <span>{p.ownerPhone}</span>
                          {p.ownerEmail && (
                            <>
                              <span style={{ color: '#6B7280', margin: '0 0.4rem' }}>•</span>
                              <span>{p.ownerEmail}</span>
                            </>
                          )}
                        </div>

                        {/* UPI ID display with Copy & Quick Pay Buttons */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                          <span style={{ color: '#9CA3AF', fontSize: '0.8125rem' }}>UPI ID:</span>
                          <div
                            style={{
                              background: 'rgba(200, 169, 81, 0.08)',
                              border: '1px solid rgba(200, 169, 81, 0.25)',
                              borderRadius: '6px',
                              padding: '0.25rem 0.65rem',
                              fontFamily: 'monospace',
                              color: '#F1EFE7',
                              fontWeight: 700,
                              fontSize: '0.9rem',
                            }}
                          >
                            {p.upiId}
                          </div>

                          <button
                            type="button"
                            onClick={() => copyUpi(p.upiId)}
                            style={{
                              background: copiedUpi === p.upiId ? 'rgba(52, 211, 153, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                              border: copiedUpi === p.upiId ? '1px solid #34D399' : '1px solid rgba(255, 255, 255, 0.15)',
                              color: copiedUpi === p.upiId ? '#34D399' : '#D1D5DB',
                              padding: '0.25rem 0.65rem',
                              borderRadius: '6px',
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontWeight: 600,
                            }}
                            title="Copy UPI address for GPay / PhonePe / Paytm"
                          >
                            <i className={`fa-solid ${copiedUpi === p.upiId ? 'fa-check' : 'fa-copy'}`} />
                            {copiedUpi === p.upiId ? 'Copied!' : 'Copy UPI'}
                          </button>

                          <a
                            href={`upi://pay?pa=${encodeURIComponent(p.upiId)}&pn=${encodeURIComponent(p.ownerName)}&am=${p.amount}&tn=JodiMaker%20Referral%20Payout`}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              background: 'rgba(52, 211, 153, 0.1)',
                              border: '1px solid rgba(52, 211, 153, 0.3)',
                              color: '#34D399',
                              padding: '0.25rem 0.65rem',
                              borderRadius: '6px',
                              fontSize: '0.78rem',
                              textDecoration: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontWeight: 600,
                            }}
                            title="Open in UPI App on phone or desktop"
                          >
                            <i className="fa-solid fa-arrow-up-right-from-square" /> Pay via App
                          </a>
                        </div>

                        {/* Extra notes / UTR info if already processed */}
                        {p.status === 'paid' && (
                          <div style={{ marginTop: '0.65rem', fontSize: '0.78rem', color: '#9CA3AF' }}>
                            <span>Processed: {p.processedAt ? new Date(p.processedAt).toLocaleString('en-IN') : '—'}</span>
                            {p.utrNumber && <span style={{ marginLeft: '0.8rem', color: '#34D399' }}>UTR/Ref: <strong>{p.utrNumber}</strong></span>}
                            {p.notes && <span style={{ marginLeft: '0.8rem' }}>({p.notes})</span>}
                          </div>
                        )}

                        {p.status === 'rejected' && (
                          <div style={{ marginTop: '0.65rem', fontSize: '0.78rem', color: '#F87171' }}>
                            <span>Reason: {p.notes || 'Rejected'}</span>
                          </div>
                        )}
                      </div>

                      {/* Right: Manual Actions */}
                      {p.status === 'pending' && (
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => openMarkPaidModal(p)}
                            style={{
                              fontSize: '0.8125rem',
                              padding: '0.45rem 0.95rem',
                              background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
                              borderColor: '#10B981',
                              color: '#FFF',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                            }}
                          >
                            <i className="fa-solid fa-check" /> Mark as Paid
                          </button>

                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => openRejectModal(p)}
                            style={{
                              fontSize: '0.8125rem',
                              padding: '0.45rem 0.75rem',
                              color: '#F87171',
                              borderColor: 'rgba(248, 113, 113, 0.35)',
                            }}
                          >
                            <i className="fa-solid fa-xmark" /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 2: REFERRAL ACCOUNTS ────────────────────────────── */}
        {activeTab === 'accounts' && (
          <div>
            {/* Search */}
            <div style={{ marginBottom: '1.25rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
                <i
                  className="fa-solid fa-magnifying-glass"
                  style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#6B7280' }}
                />
                <input
                  className="form-input"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by code, user name, phone, or email..."
                  style={{ paddingLeft: '2.4rem' }}
                />
              </div>
            </div>

            {/* Accounts List */}
            {loading ? (
              <div style={{ textAlign: 'center', color: '#6B7280', padding: '4rem' }}>
                <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#C8A951' }} />
              </div>
            ) : filteredRefs.length === 0 ? (
              <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: '#6B7280' }}>
                <i className="fa-solid fa-share-nodes" style={{ fontSize: '2.5rem', marginBottom: '0.75rem', opacity: 0.4 }} />
                <p style={{ margin: 0, fontSize: '0.9375rem', color: '#9CA3AF' }}>
                  {search ? 'No referrals match your search filter.' : 'No referral accounts exist yet.'}
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {filteredRefs.map((ref) => (
                  <div key={ref._id} className="glass-card" style={{ padding: '1.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.35rem' }}>
                          <span
                            style={{
                              fontFamily: 'var(--font-family-display)',
                              fontWeight: 700,
                              fontSize: '1.125rem',
                              color: '#C8A951',
                              letterSpacing: '0.05em',
                            }}
                          >
                            {ref.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyCode(ref.code)}
                            style={{
                              background: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.1)',
                              color: copiedCode === ref.code ? '#34D399' : '#9CA3AF',
                              borderRadius: '4px',
                              padding: '0.15rem 0.45rem',
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                            }}
                            title="Copy referral code"
                          >
                            <i className={`fa-solid ${copiedCode === ref.code ? 'fa-check' : 'fa-copy'}`} />
                          </button>
                        </div>

                        <div style={{ color: '#9CA3AF', fontSize: '0.875rem' }}>
                          <strong style={{ color: '#F1EFE7' }}>{ref.ownerName}</strong> · {ref.ownerPhone}{' '}
                          {ref.ownerEmail ? `· ${ref.ownerEmail}` : ''}
                        </div>

                        <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                          <Stat label="Total Earned" value={`₹${ref.totalEarned || 0}`} color="#34D399" />
                          <Stat label="Available Balance" value={`₹${ref.pendingAmount || 0}`} color="#34D399" />
                          <Stat label="Pending Delivery" value={`₹${ref.pendingClearance || 0}`} color="#F59E0B" />
                          <Stat label="Paid Out" value={`₹${ref.paidAmount || 0}`} color="#7DD3FC" />
                          <Stat label="Redemptions" value={ref.redeemedOrders?.length || 0} />
                        </div>
                      </div>

                      {/* Actions */}
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => openEditModal(ref)}
                          style={{ fontSize: '0.8125rem', padding: '0.35rem 0.75rem' }}
                        >
                          <i className="fa-solid fa-pen-to-square" /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => setDeletingRef(ref)}
                          style={{ fontSize: '0.8125rem', padding: '0.35rem 0.75rem', color: '#F87171', borderColor: 'rgba(248,113,113,0.3)' }}
                        >
                          <i className="fa-solid fa-trash-can" /> Delete
                        </button>
                      </div>
                    </div>

                    {/* Referred Orders Breakdown */}
                    {ref.redeemedOrders?.length > 0 && (
                      <div style={{ marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.875rem' }}>
                        <div style={{ color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>
                          Referred Orders
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          {ref.redeemedOrders.map((ro, ri) => {
                            const isObj = typeof ro === 'object' && ro !== null
                            const status = isObj ? (ro.status || 'credited') : 'credited'
                            const rawNum = isObj ? (ro.orderNumber || ro.orderId) : ro
                            const orderNum = (rawNum && String(rawNum) !== 'undefined') ? String(rawNum) : `Order #${ri + 1}`
                            const reward = isObj ? (ro.rewardAmount || 50) : 50
                            const custName = isObj && ro.customerName && ro.customerName !== 'undefined' ? ro.customerName : ''
                            return (
                              <div key={ri} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.35rem 0', fontSize: '0.8125rem', flexWrap: 'wrap' }}>
                                <span style={{ fontFamily: 'monospace', color: '#C8A951', fontWeight: 600 }}>{orderNum}</span>
                                {custName && <span style={{ color: '#F1EFE7' }}>{custName}</span>}
                                <span style={{ color: status === 'credited' ? '#34D399' : '#F59E0B', fontWeight: 700 }}>₹{reward}</span>
                                <span
                                  style={{
                                    fontSize: '0.72rem',
                                    padding: '0.1rem 0.4rem',
                                    borderRadius: '3px',
                                    fontWeight: 600,
                                    background: status === 'credited' ? 'rgba(52,211,153,0.1)' : 'rgba(245,158,11,0.1)',
                                    color: status === 'credited' ? '#34D399' : '#F59E0B',
                                  }}
                                >
                                  {status === 'credited' ? 'Credited' : 'Pending Delivery'}
                                </span>
                                {isObj && ro.createdAt && (
                                  <span style={{ color: '#6B7280', fontSize: '0.72rem', marginLeft: 'auto' }}>
                                    {new Date(ro.createdAt).toLocaleDateString('en-IN')}
                                  </span>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── MODAL 1: MARK PAYOUT AS PAID ────────────────────────── */}
        {payingTarget && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 600,
              background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
            }}
          >
            <div
              className="glass-card"
              style={{
                width: '100%',
                maxWidth: '480px',
                background: '#110d24',
                borderColor: 'rgba(52, 211, 153, 0.4)',
                borderRadius: '0.75rem',
                boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8)',
                padding: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ margin: 0, color: '#F1EFE7', fontSize: '1.15rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
                  <i className="fa-solid fa-circle-check" style={{ color: '#34D399', marginRight: '0.5rem' }} />
                  Confirm Manual UPI Transfer
                </h3>
                <button
                  onClick={() => setPayingTarget(null)}
                  style={{ background: 'transparent', border: 0, color: '#9CA3AF', cursor: 'pointer', fontSize: '1.1rem' }}
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>

              {/* Summary box */}
              <div
                style={{
                  background: 'rgba(52, 211, 153, 0.06)',
                  border: '1px solid rgba(52, 211, 153, 0.25)',
                  borderRadius: '0.5rem',
                  padding: '1rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ color: '#9CA3AF', fontSize: '0.8125rem' }}>Referrer Name:</span>
                  <strong style={{ color: '#F1EFE7', fontSize: '0.875rem' }}>{payingTarget.ownerName}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ color: '#9CA3AF', fontSize: '0.8125rem' }}>Amount to Pay:</span>
                  <strong style={{ color: '#34D399', fontSize: '1.1rem' }}>₹{payingTarget.amount}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: '#9CA3AF', fontSize: '0.8125rem' }}>UPI ID:</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <code style={{ color: '#C8A951', fontWeight: 700, fontSize: '0.875rem' }}>{payingTarget.upiId}</code>
                    <button
                      type="button"
                      onClick={() => copyUpi(payingTarget.upiId)}
                      style={{ background: 'none', border: 'none', color: '#34D399', cursor: 'pointer', fontSize: '0.8rem' }}
                      title="Copy"
                    >
                      <i className="fa-solid fa-copy" />
                    </button>
                  </div>
                </div>
              </div>

              <form onSubmit={handleConfirmMarkPaid} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="form-label">
                    UTR / UPI Transaction Reference (Optional)
                  </label>
                  <input
                    className="form-input"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="e.g. 408221893123 or GPay Ref #"
                  />
                  <p style={{ color: '#6B7280', fontSize: '0.75rem', margin: '0.25rem 0 0' }}>
                    Helps in accounting records and customer verification.
                  </p>
                </div>

                <div>
                  <label className="form-label">Admin Notes</label>
                  <input
                    className="form-input"
                    value={payoutNotes}
                    onChange={(e) => setPayoutNotes(e.target.value)}
                    placeholder="e.g. Paid directly via Google Pay / Paytm"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setPayingTarget(null)}
                    disabled={processingPayout}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={processingPayout}
                    style={{ background: '#059669', borderColor: '#059669' }}
                  >
                    {processingPayout ? (
                      <>
                        <i className="fa-solid fa-spinner fa-spin" /> Confirming…
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check" /> Confirm & Mark as Paid
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL 2: REJECT PAYOUT REQUEST ──────────────────────── */}
        {rejectingTarget && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 600,
              background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
            }}
          >
            <div
              className="glass-card"
              style={{
                width: '100%',
                maxWidth: '440px',
                background: '#110d24',
                borderColor: 'rgba(248, 113, 113, 0.4)',
                borderRadius: '0.75rem',
                boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8)',
                padding: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0, color: '#F1EFE7', fontSize: '1.15rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
                  <i className="fa-solid fa-triangle-exclamation" style={{ color: '#F87171', marginRight: '0.5rem' }} />
                  Reject Payout Request?
                </h3>
                <button
                  onClick={() => setRejectingTarget(null)}
                  style={{ background: 'transparent', border: 0, color: '#9CA3AF', cursor: 'pointer', fontSize: '1.1rem' }}
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>

              <p style={{ color: '#9CA3AF', fontSize: '0.85rem', marginBottom: '1rem', lineHeight: 1.5 }}>
                Reject ₹{rejectingTarget.amount} payout request for <strong>{rejectingTarget.ownerName}</strong> (UPI: {rejectingTarget.upiId}).
                The balance will remain in their account so they can request again with correct details.
              </p>

              <form onSubmit={handleConfirmReject} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="form-label">Rejection Reason</label>
                  <input
                    className="form-input"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setRejectingTarget(null)}
                    disabled={processingReject}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={processingReject}
                    style={{ background: '#DC2626', borderColor: '#DC2626' }}
                  >
                    {processingReject ? (
                      <>
                        <i className="fa-solid fa-spinner fa-spin" /> Rejecting…
                      </>
                    ) : (
                      'Confirm Reject'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL 3: CREATE / EDIT CUSTOM REFERRAL CODE ────────── */}
        {showModal && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 600,
              background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
            }}
          >
            <div
              className="glass-card"
              style={{
                width: '100%',
                maxWidth: '500px',
                background: '#110d24',
                borderColor: 'rgba(200, 169, 81, 0.3)',
                borderRadius: '0.75rem',
                boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8)',
                padding: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ margin: 0, color: '#F1EFE7', fontSize: '1.15rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
                  <i className="fa-solid fa-share-nodes" style={{ color: '#C8A951', marginRight: '0.5rem' }} />
                  {editingRef ? 'Edit Referral Code' : 'Create Custom Referral Code'}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  style={{ background: 'transparent', border: 0, color: '#9CA3AF', cursor: 'pointer', fontSize: '1.1rem' }}
                >
                  <i className="fa-solid fa-xmark" />
                </button>
              </div>

              <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="form-label">
                    Referral Code <span style={{ color: '#F87171' }}>*</span>
                  </label>
                  <input
                    className="form-input"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. VIP50"
                    required
                    style={{ textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'monospace' }}
                  />
                  <p style={{ color: '#6B7280', fontSize: '0.75rem', margin: '0.25rem 0 0' }}>
                    Alphanumeric code that friends enter at checkout.
                  </p>
                </div>

                <div>
                  <label className="form-label">
                    Owner / Referrer Full Name <span style={{ color: '#F87171' }}>*</span>
                  </label>
                  <input
                    className="form-input"
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    placeholder="e.g. Rahul Sharma"
                    required
                  />
                </div>

                <div>
                  <label className="form-label">
                    Owner Mobile Number <span style={{ color: '#F87171' }}>*</span>
                  </label>
                  <input
                    className="form-input"
                    value={form.ownerPhone}
                    onChange={(e) => setForm({ ...form, ownerPhone: e.target.value.replace(/[^0-9+\s\-()]/g, '') })}
                    placeholder="e.g. 9876543210 or +91 9876543210"
                    required
                  />
                </div>

                <div>
                  <label className="form-label">Owner Email Address (Optional)</label>
                  <input
                    className="form-input"
                    type="email"
                    value={form.ownerEmail}
                    onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                    placeholder="e.g. rahul@example.com"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setShowModal(false)}
                    disabled={saving}
                    style={{ fontSize: '0.8125rem' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={saving}
                    style={{ fontSize: '0.8125rem' }}
                  >
                    {saving ? (
                      <>
                        <i className="fa-solid fa-spinner fa-spin" /> Saving…
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check" /> {editingRef ? 'Update Code' : 'Create Referral Code'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL 4: DELETE CONFIRMATION ────────────────────────── */}
        {deletingRef && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 600,
              background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
            }}
          >
            <div
              className="glass-card"
              style={{
                width: '100%',
                maxWidth: '420px',
                background: '#110d24',
                borderColor: 'rgba(248, 113, 113, 0.4)',
                borderRadius: '0.75rem',
                boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8)',
                padding: '1.5rem',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'rgba(248, 113, 113, 0.15)',
                  color: '#F87171',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.35rem',
                  margin: '0 auto 1rem',
                }}
              >
                <i className="fa-solid fa-triangle-exclamation" />
              </div>

              <h3 style={{ margin: '0 0 0.5rem', color: '#F1EFE7', fontSize: '1.15rem', fontWeight: 700 }}>
                Delete Referral Code?
              </h3>
              <p style={{ color: '#9CA3AF', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.4' }}>
                Are you sure you want to delete referral code <strong style={{ color: '#C8A951' }}>{deletingRef.code}</strong> belonging to <strong>{deletingRef.ownerName}</strong>?
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setDeletingRef(null)}
                  disabled={deleting}
                  style={{ fontSize: '0.8125rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  style={{
                    background: '#DC2626',
                    color: '#FFF',
                    border: 'none',
                    borderRadius: '0.375rem',
                    padding: '0.5rem 1.25rem',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                  }}
                >
                  {deleting ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin" /> Deleting…
                    </>
                  ) : (
                    'Yes, Delete Code'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

function Stat({ label, value, color = '#F1EFE7' }) {
  return (
    <div>
      <div style={{ color: '#6B7280', fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        {label}
      </div>
      <div style={{ color, fontSize: '1rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
        {value}
      </div>
    </div>
  )
}

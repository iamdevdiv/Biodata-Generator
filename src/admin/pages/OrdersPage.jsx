import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext'
import AdminLayout from '../components/AdminLayout'
import useToast from '../../hooks/useToast'

const STATUS_COLOR = {
  pending: '#F59E0B',
  processing: '#C8A951',
  delivered: '#34D399',
  rejected: '#F87171',
}

const STATUSES = ['all', 'pending', 'processing', 'delivered', 'rejected']
const MODES    = ['all', 'razorpay', 'manual', 'test']
const PAYMENT_STATUSES = ['all', 'verified', 'pending', 'failed']

function formatTitleCase(str) {
  if (!str) return '—'
  const specialMap = {
    test: 'Test Mode',
    manual: 'Manual UPI',
    razorpay: 'Razorpay',
    pending: 'Pending',
    processing: 'Processing',
    delivered: 'Delivered',
    rejected: 'Rejected',
    paid: 'Paid',
    unpaid: 'Unpaid',
    verified: 'Verified',
    failed: 'Failed',
  }
  const clean = String(str).trim().toLowerCase()
  if (specialMap[clean]) return specialMap[clean]
  return String(str)
    .replace(/_/g, ' ')
    .replace(/\b([a-z])/g, c => c.toUpperCase())
}

export default function OrdersPage() {
  const { apiCall, isSuperAdmin } = useAdminAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [orders, setOrders]   = useState([])
  const [total, setTotal]     = useState(0)
  const [page, setPage]       = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [status, setStatus]   = useState('all')
  const [mode, setMode]       = useState('all')
  const [paymentStatus, setPaymentStatus] = useState('all')

  const [deletingOrder, setDeletingOrder] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page, limit: 20 })
      if (search) params.set('search', search)
      if (status !== 'all') params.set('status', status)
      if (mode !== 'all')   params.set('paymentMode', mode)
      if (paymentStatus !== 'all') params.set('paymentStatus', paymentStatus)

      const data = await apiCall(`/orders?${params}`)
      setOrders(data.orders || [])
      setTotal(data.total || 0)
    } catch (err) {
      toast.error(err.message || 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [page, search, status, mode, paymentStatus])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const handleDeleteOrder = async () => {
    if (!deletingOrder) return
    setDeleting(true)
    try {
      await apiCall(`/orders/${deletingOrder._id}`, { method: 'DELETE' })
      toast.success(`Order ${deletingOrder.orderId} deleted successfully!`)
      setDeletingOrder(null)
      fetchOrders()
    } catch (err) {
      toast.error(err.message || 'Failed to delete order')
    } finally {
      setDeleting(false)
    }
  }

  const tableHeaders = ['Order ID', 'Customer', 'Phone', 'Template', 'Amount', 'Mode', 'Payment', 'Status', 'Date']
  if (isSuperAdmin) tableHeaders.push('Actions')

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem' }}>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.375rem', color: '#F1EFE7', marginBottom: '1.25rem' }}>
          Orders
          <span style={{ marginLeft: '0.625rem', fontSize: '0.875rem', color: '#6B7280', fontWeight: 400 }}>({total} total)</span>
        </h1>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <input
            className="form-input"
            style={{ flex: '1 1 220px', minWidth: '180px' }}
            placeholder="Search by name, phone, order ID..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
          <select className="form-input" style={{ flex: '1 1 140px', minWidth: '130px' }} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
            {STATUSES.map(s => <option key={s} value={s}>{s === 'all' ? 'All Order Status' : formatTitleCase(s)}</option>)}
          </select>
          <select className="form-input" style={{ flex: '1 1 150px', minWidth: '140px' }} value={paymentStatus} onChange={e => { setPaymentStatus(e.target.value); setPage(1) }}>
            {PAYMENT_STATUSES.map(ps => <option key={ps} value={ps}>{ps === 'all' ? 'All Payment Status' : `Payment: ${formatTitleCase(ps)}`}</option>)}
          </select>
          <select className="form-input" style={{ flex: '1 1 140px', minWidth: '130px' }} value={mode} onChange={e => { setMode(e.target.value); setPage(1) }}>
            {MODES.map(m => <option key={m} value={m}>{m === 'all' ? 'All Payment Modes' : formatTitleCase(m)}</option>)}
          </select>
        </div>

        <div className="glass-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                  {tableHeaders.map(h => (
                    <th key={h} style={{ padding: '0.625rem 1rem', textAlign: 'left', color: '#6B7280', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={tableHeaders.length} style={{ padding: '3rem', textAlign: 'center', color: '#6B7280' }}>
                    <i className="fa-solid fa-spinner fa-spin" /> Loading...
                  </td></tr>
                ) : orders.length === 0 ? (
                  <tr><td colSpan={tableHeaders.length} style={{ padding: '3rem', textAlign: 'center', color: '#4B5563' }}>No orders found</td></tr>
                ) : orders.map(order => (
                  <tr
                    key={order._id}
                    style={{ borderTop: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer', transition: 'background 0.15s' }}
                    onClick={() => navigate(`/admin/orders/${order.orderId}`)}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '0.75rem 1rem', color: '#C8A951', fontSize: '0.8125rem', fontFamily: 'monospace' }}>{order.orderId}</td>
                    <td style={{ padding: '0.75rem 1rem', color: '#F1EFE7', fontSize: '0.875rem' }}>{order.customerName}</td>
                    <td style={{ padding: '0.75rem 1rem', color: '#9CA3AF', fontSize: '0.8125rem' }}>{order.customerPhone}</td>
                    <td style={{ padding: '0.75rem 1rem', color: '#9CA3AF', fontSize: '0.8125rem' }}>{order.templateName || '—'}</td>
                    <td style={{ padding: '0.75rem 1rem', color: '#34D399', fontWeight: 600 }}>₹{order.amount}</td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <Badge color={order.paymentMode === 'razorpay' ? '#A78BFA' : '#7DD3FC'}>{formatTitleCase(order.paymentMode)}</Badge>
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <Badge color={order.paymentStatus === 'verified' || order.paymentStatus === 'paid' ? '#34D399' : '#F59E0B'}>{formatTitleCase(order.paymentStatus)}</Badge>
                    </td>
                    <td style={{ padding: '0.75rem 1rem' }}>
                      <Badge color={STATUS_COLOR[order.status] || '#9CA3AF'}>{formatTitleCase(order.status)}</Badge>
                    </td>
                    <td style={{ padding: '0.75rem 1rem', color: '#6B7280', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                      {new Date(order.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    {isSuperAdmin && (
                      <td style={{ padding: '0.75rem 1rem' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => setDeletingOrder(order)}
                          style={{
                            padding: '0.3rem 0.6rem',
                            fontSize: '0.75rem',
                            color: '#F87171',
                            borderColor: 'rgba(248,113,113,0.3)',
                          }}
                          title="Delete Order (Super Admin)"
                        >
                          <i className="fa-solid fa-trash-can" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        {total > 20 && (
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginTop: '1.25rem' }}>
            <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span style={{ color: '#9CA3AF', fontSize: '0.875rem', alignSelf: 'center' }}>Page {page} of {Math.ceil(total / 20)}</span>
            <button className="btn-ghost" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        )}

        {/* Delete Order Confirmation Modal (Superadmin) */}
        {deletingOrder && (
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
                Delete Order Permanently?
              </h3>
              <p style={{ color: '#9CA3AF', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.45' }}>
                Are you sure you want to delete order <strong style={{ color: '#C8A951' }}>{deletingOrder.orderId}</strong> ({deletingOrder.customerName})?
                <br /><br />
                <span style={{ color: '#F87171', fontSize: '0.8rem' }}>
                  This will permanently remove the order and associated generated files.
                </span>
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setDeletingOrder(null)}
                  disabled={deleting}
                  style={{ fontSize: '0.8125rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteOrder}
                  disabled={deleting}
                  style={{
                    background: '#DC2626',
                    color: '#FFF',
                    border: 'none',
                    borderRadius: '0.375rem',
                    padding: '0.55rem 1.25rem',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  {deleting ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin" /> Deleting…
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-trash-can" /> Yes, Delete Order
                    </>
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

function Badge({ color, children }) {
  return (
    <span style={{ padding: '0.1875rem 0.5rem', borderRadius: '4px', fontSize: '0.6875rem', fontWeight: 600, background: `${color}1a`, color }}>
      {children}
    </span>
  )
}

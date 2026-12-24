import { useEffect, useState } from 'react'
import { useAdminAuth } from '../context/AdminAuthContext'
import AdminLayout from '../components/AdminLayout'
import AutoMarquee from '../../components/AutoMarquee'

function StatCard({ icon, iconColor, label, value, sub }) {
  return (
    <div className="glass-card" style={{ padding: '1.25rem', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
        <div style={{
          width: '38px', height: '38px', borderRadius: '10px', flexShrink: 0,
          background: `${iconColor}1a`, border: `1px solid ${iconColor}33`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <i className={`fa-solid ${icon}`} style={{ color: iconColor, fontSize: '0.95rem' }} />
        </div>
        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <div style={{ color: '#9CA3AF', fontSize: '0.78rem', marginBottom: '0.2rem', fontWeight: 500 }}>
            <AutoMarquee>{label}</AutoMarquee>
          </div>
          <div style={{ color: '#F1EFE7', fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.35rem', lineHeight: 1.1 }}>
            <AutoMarquee>{value}</AutoMarquee>
          </div>
          {sub && <div style={{ color: '#6B7280', fontSize: '0.72rem', marginTop: '0.2rem' }}>{sub}</div>}
        </div>
      </div>
    </div>
  )
}

const STATUS_COLOR = {
  pending: '#F59E0B',
  processing: '#C8A951',
  delivered: '#34D399',
  rejected: '#F87171',
}

export default function DashboardPage() {
  const { apiCall } = useAdminAuth()
  const [stats, setStats] = useState(null)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      apiCall('/stats'),
      apiCall('/orders?limit=8'),
    ]).then(([s, o]) => {
      setStats(s)
      setOrders(o.orders)
    }).finally(() => setLoading(false))
  }, [])

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem' }}>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.375rem', color: '#F1EFE7', marginBottom: '0.25rem' }}>
          Dashboard
        </h1>
        <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: '1.75rem' }}>
          Welcome back. Here's what's happening today.
        </p>

        {loading ? (
          <div style={{ color: '#6B7280', textAlign: 'center', padding: '3rem' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '1.5rem' }} />
          </div>
        ) : (
          <>
            {/* Stat cards */}
            <div className="admin-stat-grid" style={{ marginBottom: '2rem' }}>
              <StatCard icon="fa-receipt" iconColor="#C8A951" label="Total Orders" value={stats?.totalOrders ?? 0} />
              <StatCard icon="fa-indian-rupee-sign" iconColor="#34D399" label="Total Revenue" value={`₹${stats?.totalRevenue?.toLocaleString('en-IN') ?? 0}`} />
              <StatCard icon="fa-clock" iconColor="#F59E0B" label="Pending" value={stats?.pendingOrders ?? 0} />
              <StatCard icon="fa-circle-check" iconColor="#34D399" label="Delivered" value={stats?.deliveredOrders ?? 0} />
              <StatCard icon="fa-mobile-screen" iconColor="#7DD3FC" label="Manual Payments" value={stats?.manualOrders ?? 0} />
              <StatCard icon="fa-credit-card" iconColor="#A78BFA" label="Razorpay" value={stats?.razorpayOrders ?? 0} />
            </div>

            {/* Recent orders */}
            <div className="glass-card" style={{ overflow: 'hidden' }}>
              <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'var(--font-family-display)', fontWeight: 600, fontSize: '0.9375rem', color: '#F1EFE7' }}>Recent Orders</span>
                <a href="/admin/orders" style={{ color: '#C8A951', fontSize: '0.8125rem' }}>View all →</a>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'rgba(255,255,255,0.02)' }}>
                      {['Order ID', 'Customer', 'Template', 'Amount', 'Mode', 'Status', 'Date'].map(h => (
                        <th key={h} style={{ padding: '0.625rem 1rem', textAlign: 'left', color: '#6B7280', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap' }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => (
                      <tr key={order._id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                        onClick={() => window.location.href = `/admin/orders/${order.orderId}`}>
                        <td style={{ padding: '0.75rem 1rem', color: '#C8A951', fontSize: '0.8125rem', fontFamily: 'monospace' }}>{order.orderId}</td>
                        <td style={{ padding: '0.75rem 1rem', color: '#F1EFE7', fontSize: '0.875rem' }}>{order.customerName}</td>
                        <td style={{ padding: '0.75rem 1rem', color: '#9CA3AF', fontSize: '0.8125rem' }}>{order.templateName || '—'}</td>
                        <td style={{ padding: '0.75rem 1rem', color: '#34D399', fontSize: '0.875rem', fontWeight: 600 }}>₹{order.amount}</td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span style={{ padding: '0.1875rem 0.5rem', borderRadius: '4px', fontSize: '0.6875rem', fontWeight: 600, background: order.paymentMode === 'razorpay' ? 'rgba(167,139,250,0.15)' : 'rgba(125,211,252,0.15)', color: order.paymentMode === 'razorpay' ? '#A78BFA' : '#7DD3FC' }}>
                            {order.paymentMode === 'razorpay' ? 'Razorpay' : order.paymentMode === 'manual' ? 'Manual UPI' : order.paymentMode === 'test' ? 'Test Mode' : (order.paymentMode || '—')}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <span style={{ padding: '0.1875rem 0.625rem', borderRadius: '4px', fontSize: '0.6875rem', fontWeight: 600, background: `${STATUS_COLOR[order.status] || '#9CA3AF'}1a`, color: STATUS_COLOR[order.status] || '#9CA3AF' }}>
                            {order.status === 'pending' ? 'Pending' : order.status === 'processing' ? 'Processing' : order.status === 'delivered' ? 'Delivered' : order.status === 'rejected' ? 'Rejected' : (order.status || '—')}
                          </span>
                        </td>
                        <td style={{ padding: '0.75rem 1rem', color: '#6B7280', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                          {new Date(order.createdAt).toLocaleDateString('en-IN')}
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: '#4B5563' }}>
                          No orders yet
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}

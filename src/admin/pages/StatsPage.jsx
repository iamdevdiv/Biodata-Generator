import { useEffect, useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAdminAuth } from '../context/AdminAuthContext'
import AutoMarquee from '../../components/AutoMarquee'

export default function StatsPage() {
  const { apiCall } = useAdminAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiCall('/stats')
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem' }}>
        
        {/* Page Heading */}
        <h1 style={{
          fontFamily: 'var(--font-family-display)',
          fontWeight: 700,
          fontSize: '1.375rem',
          color: '#F1EFE7',
          marginBottom: '1.5rem',
        }}>
          Reports &amp; Statistics
        </h1>

        {loading ? (
          <div style={{ textAlign: 'center', color: '#6B7280', padding: '3rem' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.5rem' }} />
            Loading statistics…
          </div>
        ) : !stats ? (
          <div className="glass-card" style={{ padding: '2.5rem', textAlign: 'center', color: '#6B7280' }}>
            Failed to load reports.
          </div>
        ) : (
          <>
            {/* Top Stat Cards */}
            <div className="admin-stat-grid" style={{ marginBottom: '1.75rem' }}>
              <StatCard
                icon="fa-solid fa-cart-shopping"
                iconColor="#C8A951"
                label="Total Orders"
                value={stats.totalOrders ?? 0}
              />
              <StatCard
                icon="fa-solid fa-indian-rupee-sign"
                iconColor="#34D399"
                label="Total Revenue"
                value={`₹${stats.totalRevenue ?? 0}`}
              />
              <StatCard
                icon="fa-solid fa-circle-check"
                iconColor="#7DD3FC"
                label="Delivered"
                value={stats.deliveredOrders ?? 0}
              />
              <StatCard
                icon="fa-solid fa-clock"
                iconColor="#F59E0B"
                label="Pending Delivery"
                value={stats.pendingOrders ?? 0}
              />
            </div>

            {/* Top Templates Table */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.2rem' }}>
                <i className="fa-solid fa-chart-pie" style={{ color: '#C8A951', fontSize: '1rem' }} />
                <h2 style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                  color: '#F1EFE7',
                  margin: 0,
                }}>
                  Top Performing Templates
                </h2>
              </div>

              {stats.revenueByTemplate && stats.revenueByTemplate.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', textAlign: 'left' }}>
                        <th style={{ padding: '0.65rem 0.85rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Template</th>
                        <th style={{ padding: '0.65rem 0.85rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Orders</th>
                        <th style={{ padding: '0.65rem 0.85rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.revenueByTemplate.map((row, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '0.85rem', color: '#F1EFE7', fontWeight: 600, fontSize: '0.875rem' }}>
                            {row._id || 'Standard Template'}
                          </td>
                          <td style={{ padding: '0.85rem', color: '#9CA3AF', fontSize: '0.875rem' }}>
                            {row.count} orders
                          </td>
                          <td style={{ padding: '0.85rem', color: '#34D399', fontWeight: 700, fontSize: '0.9rem' }}>
                            ₹{row.revenue}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem' }}>
                  No paid orders recorded yet.
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  )
}

function StatCard({ icon, iconColor, label, value }) {
  return (
    <div className="glass-card" style={{ padding: '1.25rem', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', gap: '0.5rem' }}>
        <div style={{ flex: 1, minWidth: 0, color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
          <AutoMarquee>{label}</AutoMarquee>
        </div>
        <div style={{
          width: '30px',
          height: '30px',
          borderRadius: '6px',
          background: `${iconColor}15`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: iconColor,
          fontSize: '0.85rem',
          flexShrink: 0,
        }}>
          <i className={icon} />
        </div>
      </div>
      <div style={{
        fontFamily: 'var(--font-family-display)',
        fontWeight: 800,
        fontSize: '1.45rem',
        color: '#F1EFE7',
        overflow: 'hidden',
      }}>
        <AutoMarquee>{value}</AutoMarquee>
      </div>
    </div>
  )
}

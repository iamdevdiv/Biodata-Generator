import { Routes, Route, Navigate } from 'react-router-dom'
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext'
import LoginPage        from './pages/LoginPage'
import DashboardPage    from './pages/DashboardPage'
import OrdersPage       from './pages/OrdersPage'
import OrderDetailPage  from './pages/OrderDetailPage'
import ConfigPage       from './pages/ConfigPage'
import ReferralsPage    from './pages/ReferralsPage'
import TemplatesPage    from './pages/TemplatesPage'
import CouponsPage      from './pages/CouponsPage'
import UsersPage        from './pages/UsersPage'
import StatsPage        from './pages/StatsPage'
import DeliveryPage     from './pages/DeliveryPage'
import ChangePasswordPage from './pages/ChangePasswordPage'

function RequireAuth({ children }) {
  const { user, loading } = useAdminAuth()
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B0817' }}>
      <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#C8A951' }} />
    </div>
  )
  return user ? children : <Navigate to="/admin/login" replace />
}

function RequireSuperAdmin({ children }) {
  const { user, isSuperAdmin } = useAdminAuth()
  if (!user) return <Navigate to="/admin/login" replace />
  if (!isSuperAdmin) return <Navigate to="/admin" replace />
  return children
}

export default function AdminApp() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
        <Route path="orders/:id" element={<RequireAuth><OrderDetailPage /></RequireAuth>} />
        <Route path="referrals" element={<RequireAuth><ReferralsPage /></RequireAuth>} />
        <Route path="templates" element={<RequireAuth><TemplatesPage /></RequireAuth>} />
        <Route path="stats" element={<RequireAuth><StatsPage /></RequireAuth>} />
        <Route path="change-password" element={<RequireAuth><ChangePasswordPage /></RequireAuth>} />
        <Route path="delivery" element={<RequireSuperAdmin><DeliveryPage /></RequireSuperAdmin>} />
        <Route path="coupons" element={<RequireSuperAdmin><CouponsPage /></RequireSuperAdmin>} />
        <Route path="users" element={<RequireSuperAdmin><UsersPage /></RequireSuperAdmin>} />
        <Route path="config" element={<RequireSuperAdmin><ConfigPage /></RequireSuperAdmin>} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminAuthProvider>
  )
}

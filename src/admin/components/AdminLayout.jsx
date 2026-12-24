import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: 'fa-gauge', exact: true },
  { to: '/admin/orders', label: 'Orders', icon: 'fa-receipt' },
  { to: '/admin/templates', label: 'Templates', icon: 'fa-images' },
  { to: '/admin/referrals', label: 'Referrals', icon: 'fa-share-nodes' },
  { to: '/admin/stats', label: 'Statistics', icon: 'fa-chart-line' },
  { to: '/admin/change-password', label: 'Change Password', icon: 'fa-key' },
]
const SUPER_NAV = [
  { to: '/admin/delivery', label: 'Biodata Delivery', icon: 'fa-paper-plane' },
  { to: '/admin/coupons', label: 'Coupons', icon: 'fa-tag' },
  { to: '/admin/users', label: 'Users', icon: 'fa-users' },
  { to: '/admin/config', label: 'Configuration', icon: 'fa-sliders' },
]

export default function AdminLayout({ children }) {
  const { user, logout, isSuperAdmin } = useAdminAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  function signOut() { logout(); navigate('/admin/login') }
  const nav = (links) => links.map(link => <NavLink key={link.to} to={link.to} end={link.exact} onClick={close} className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}><i className={`fa-solid ${link.icon}`} />{link.label}</NavLink>)

  return <div className="admin-shell">
    <header className="admin-mobile-bar"><Link to="/admin" onClick={close} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}><img src="/favicon.svg" alt="JodiMaker" style={{ width: '18px', height: '18px' }} /> JodiMaker</Link><button aria-label="Toggle admin navigation" onClick={() => setOpen(value => !value)}><i className={`fa-solid ${open ? 'fa-xmark' : 'fa-bars'}`} /></button></header>
    {open && <button className="admin-backdrop" aria-label="Close navigation" onClick={close} />}
    <aside className={`admin-sidebar ${open ? 'is-open' : ''}`}>
      <div className="admin-brand"><Link to="/admin" onClick={close} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}><img src="/favicon.svg" alt="JodiMaker" style={{ width: '20px', height: '20px' }} /> <span>JodiMaker</span></Link><small>{isSuperAdmin ? 'Super Admin' : 'Admin Panel'}</small></div>
      <nav className="admin-nav"><p>General</p>{nav(NAV)}{isSuperAdmin && <><p>Super Admin</p>{nav(SUPER_NAV)}</>}</nav>
      <div className="admin-account"><div className="admin-avatar">{user?.name?.[0]?.toUpperCase() || 'A'}</div><div><strong>{user?.name}</strong><small>{user?.role === 'superadmin' ? 'Super Admin' : user?.role === 'admin' ? 'Admin' : (user?.role || 'Staff')}</small></div><button onClick={signOut} title="Log out"><i className="fa-solid fa-right-from-bracket" /></button></div>
    </aside>
    <main className="admin-content" onClick={() => open && close()}>{children}</main>
  </div>
}

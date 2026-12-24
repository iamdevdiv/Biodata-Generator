import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import usePublicSettings from '../hooks/usePublicSettings'

const NAV_LINKS = [
  { to: '/',          label: 'Home' },
  { to: '/templates', label: 'Templates' },
  { to: '/blog',      label: 'Blog' },
  { to: '/referral',  label: 'Refer & Earn' },
  { to: '/contact',   label: 'Contact' },
]

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const { siteTitle } = usePublicSettings()

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [location])

  return (
    <>
      {/* ── Main Header ─────────────────────────────── */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'rgba(11, 8, 23, 0.88)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(200, 169, 81, 0.12)',
      }}>
        <div className="container-lg" style={{ padding: '0 1.5rem' }}>
          <nav style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '66px',
            gap: '1.5rem',
          }}>
            {/* Logo */}
            <Link to="/" style={{
              display: 'flex', alignItems: 'center', gap: '0.625rem',
              textDecoration: 'none', flexShrink: 0,
            }}>
              <img
                src="/favicon.svg"
                alt={siteTitle}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  objectFit: 'contain',
                  display: 'block',
                  flexShrink: 0,
                }}
              />
              <div style={{
                fontFamily: 'var(--font-family-display)',
                fontWeight: 700, fontSize: '1.2rem',
                color: '#F1EFE7', lineHeight: 1.1,
              }}>
                {siteTitle}
              </div>
            </Link>

            {/* Desktop Nav Links — CSS responsive, no Tailwind */}
            <div className="show-desktop-flex" style={{
              alignItems: 'center', gap: '1.75rem',
              flex: 1, justifyContent: 'center',
            }}>
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  className={({ isActive }) => isActive ? 'nav-link nav-link-active' : 'nav-link'}
                >
                  {link.label}
                </NavLink>
              ))}
            </div>

            {/* Right side */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', flexShrink: 0 }}>
              {/* Desktop CTA */}
              <Link to="/create" className="btn-primary show-desktop"
                style={{ padding: '0.563rem 1.125rem', fontSize: '0.875rem' }}>
                <i className="fa-solid fa-plus icon-sm" />
                Create Biodata
              </Link>

              {/* Mobile hamburger — CSS responsive, no Tailwind */}
              <button
                className="show-mobile"
                onClick={() => setMobileOpen(o => !o)}
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(200,169,81,0.18)',
                  borderRadius: '8px',
                  width: '38px', height: '38px',
                  alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: '#C8A951', fontSize: '1rem',
                  transition: 'all 0.2s', flexShrink: 0,
                }}
              >
                <i className={mobileOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars'} />
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* ── Mobile Slide-down Menu ───────────────────── */}
      <div style={{
        position: 'fixed',
        top: '66px', left: 0, right: 0,
        zIndex: 99,
        background: 'rgba(11, 8, 23, 0.97)',
        backdropFilter: 'blur(24px)',
        borderBottom: '1px solid rgba(200,169,81,0.12)',
        transform: mobileOpen ? 'translateY(0)' : 'translateY(-120%)',
        transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        padding: '1.25rem 1.5rem 1.5rem',
        display: 'flex', flexDirection: 'column', gap: '0.375rem',
      }}>
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            style={({ isActive }) => ({
              padding: '0.875rem 1rem',
              borderRadius: '0.625rem',
              fontFamily: 'var(--font-family-sans)',
              fontWeight: 500, fontSize: '1rem',
              color: isActive ? '#C8A951' : '#D1D5DB',
              background: isActive ? 'rgba(200,169,81,0.08)' : 'transparent',
              textDecoration: 'none', transition: 'all 0.15s', display: 'block',
            })}
          >
            {link.label}
          </NavLink>
        ))}
        <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '0.5rem 0' }} />
        <Link to="/create" className="btn-primary" style={{ textAlign: 'center' }}>
          <i className="fa-solid fa-plus" />
          Create Your Biodata
        </Link>
      </div>
    </>
  )
}

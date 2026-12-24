import { Link } from 'react-router-dom'
import usePublicSettings from '../hooks/usePublicSettings'

const FOOTER_LINKS = {
  Explore: [
    { to: '/templates', label: 'Biodata Templates' },
    { to: '/create', label: 'Create Biodata' },
    { to: '/blog', label: 'Guides & Blog' },
    { to: '/referral', label: 'Refer & Earn' },
  ],
  Support: [
    { to: '/contact', label: 'Contact Us' },
    { to: '/contact', label: 'Order Support' },
    { to: '/payout', label: 'Claim Payouts' },
  ],
  Legal: [
    { to: '/privacy', label: 'Privacy Policy' },
    { to: '/terms', label: 'Terms & Conditions' },
    { to: '/refund-policy', label: 'Refund Policy' },
  ],
}

const SOCIAL = [
  { icon: 'fa-brands fa-facebook-f', href: '#' },
  { icon: 'fa-brands fa-instagram', href: '#' },
  { icon: 'fa-brands fa-x-twitter', href: '#' },
  { icon: 'fa-brands fa-youtube', href: '#' },
]

export default function Footer() {
  const { siteTitle, supportEmail, supportWhatsApp, supportPhone } = usePublicSettings()

  const cleanWhatsApp = supportWhatsApp.replace(/[^0-9]/g, '')
  const displayEmail = supportEmail || 'support@biodatamaker.in'

  return (
    <footer style={{
      background: '#09060f',
      borderTop: '1px solid rgba(200, 169, 81, 0.1)',
      padding: '3.5rem 1.5rem 2rem',
      marginTop: 'auto',
    }}>
      <div className="container-lg">
        {/* Top */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '2.5rem',
          marginBottom: '2.5rem',
        }}>
          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.875rem' }}>
              <img
                src="/favicon.svg"
                alt={siteTitle}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '7px',
                  objectFit: 'contain',
                  display: 'block',
                  flexShrink: 0,
                }}
              />
              <div style={{
                fontFamily: 'var(--font-family-display)',
                fontWeight: 700, fontSize: '1.1rem', color: '#F1EFE7',
              }}>{siteTitle}</div>
            </div>
            <p style={{ color: '#4B5563', fontSize: '0.875rem', lineHeight: 1.65, maxWidth: '220px' }}>
              Create professional marriage biodatas with ease. Used by families across India.
            </p>
            {/* Social icons */}
            <div style={{ display: 'flex', gap: '0.625rem', marginTop: '1.125rem' }}>
              {SOCIAL.map((s, i) => (
                <a key={i} href={s.href}
                  style={{
                    width: '34px', height: '34px',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    borderRadius: '7px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#6B7280', fontSize: '0.875rem',
                    transition: 'all 0.2s', textDecoration: 'none',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.color = '#C8A951'; e.currentTarget.style.borderColor = 'rgba(200,169,81,0.3)' }}
                  onMouseLeave={e => { e.currentTarget.style.color = '#6B7280'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)' }}
                >
                  <i className={s.icon} />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([section, links]) => (
            <div key={section}>
              <h4 style={{
                fontFamily: 'var(--font-family-display)',
                fontWeight: 600, fontSize: '0.9375rem', color: '#F1EFE7',
                marginBottom: '0.875rem',
              }}>
                {section}
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      style={{ color: '#4B5563', fontSize: '0.875rem', textDecoration: 'none', transition: 'color 0.2s' }}
                      onMouseEnter={e => e.target.style.color = '#C8A951'}
                      onMouseLeave={e => e.target.style.color = '#4B5563'}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contact */}
          <div>
            <h4 style={{
              fontFamily: 'var(--font-family-display)',
              fontWeight: 600, fontSize: '0.9375rem', color: '#F1EFE7',
              marginBottom: '0.875rem',
            }}>
              Contact
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.125rem' }}>
              <a href={`mailto:${displayEmail}`} style={{
                color: '#4B5563', fontSize: '0.875rem', textDecoration: 'none',
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                transition: 'color 0.2s',
              }}
                onMouseEnter={e => e.currentTarget.style.color = '#C8A951'}
                onMouseLeave={e => e.currentTarget.style.color = '#4B5563'}
              >
                <i className="fa-solid fa-envelope" style={{ width: '14px', color: '#C8A951' }} />
                {displayEmail}
              </a>
              {cleanWhatsApp ? (
                <a
                  href={`https://wa.me/${cleanWhatsApp}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    color: '#4B5563', fontSize: '0.875rem', textDecoration: 'none',
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    transition: 'color 0.2s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = '#34D399'}
                  onMouseLeave={e => e.currentTarget.style.color = '#4B5563'}
                >
                  <i className="fa-brands fa-whatsapp" style={{ width: '14px', color: '#34D399' }} />
                  {supportWhatsApp}
                </a>
              ) : supportPhone ? (
                <a
                  href={`tel:${supportPhone}`}
                  style={{
                    color: '#4B5563', fontSize: '0.875rem', textDecoration: 'none',
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    transition: 'color 0.2s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.color = '#C8A951'}
                  onMouseLeave={e => e.currentTarget.style.color = '#4B5563'}
                >
                  <i className="fa-solid fa-phone" style={{ width: '14px', color: '#C8A951' }} />
                  {supportPhone}
                </a>
              ) : (
                <div style={{ color: '#4B5563', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <i className="fa-brands fa-whatsapp" style={{ width: '14px', color: '#34D399' }} />
                  WhatsApp support available
                </div>
              )}
            </div>
            <Link to="/create" className="btn-primary" style={{ padding: '0.563rem 1.125rem', fontSize: '0.8125rem' }}>
              Create Biodata Free
            </Link>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)', margin: '0 0 1.5rem' }} />

        {/* Bottom */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ color: '#374151', fontSize: '0.8125rem' }}>
            &copy; {new Date().getFullYear()} {siteTitle}. All rights reserved.
          </p>
          <p style={{ color: '#374151', fontSize: '0.8125rem' }}>
            Made with <i className="fa-solid fa-heart" style={{ color: '#C92444', fontSize: '0.75rem' }} /> for Indian families
          </p>
        </div>
      </div>
    </footer>
  )
}

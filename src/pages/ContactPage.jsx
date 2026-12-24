import { useState } from 'react'
import usePublicSettings from '../hooks/usePublicSettings'
import useToast from '../hooks/useToast'
import SEO from '../components/SEO'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', orderId: '', message: '' })
  const [submitted, setSubmitted] = useState(false)
  const { dataRetentionDays, supportEmail, supportPhone, supportWhatsApp } = usePublicSettings()
  const { toast } = useToast()

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    toast.success('Your message has been sent! We will reply within 24 hours.')
  }

  const contactCards = [
    {
      icon: 'fa-solid fa-envelope',
      iconColor: '#C8A951',
      title: 'Email',
      info: supportEmail || 'support@biodatamaker.in',
      link: `mailto:${supportEmail || 'support@biodatamaker.in'}`,
      sub: 'We reply within 24 hours on working days',
    },
    ...(supportPhone ? [{
      icon: 'fa-solid fa-phone',
      iconColor: '#7DD3FC',
      title: 'Phone Support',
      info: supportPhone,
      link: `tel:${supportPhone}`,
      sub: 'Mon to Sat, 10 AM to 6 PM',
    }] : []),
    ...(supportWhatsApp ? [{
      icon: 'fa-brands fa-whatsapp',
      iconColor: '#34D399',
      title: 'WhatsApp',
      info: supportWhatsApp,
      link: `https://wa.me/${supportWhatsApp.replace(/[^0-9]/g, '')}`,
      sub: 'Instant message support',
    }] : [
      {
        icon: 'fa-brands fa-whatsapp',
        iconColor: '#34D399',
        title: 'WhatsApp',
        info: '+91 9876543210',
        sub: 'Mon to Sat, 10 AM to 6 PM',
      }
    ]),
    {
      icon: 'fa-solid fa-box-open',
      iconColor: '#C8A951',
      title: 'Order Support',
      info: 'Include your Order ID',
      sub: `Corrections available within ${dataRetentionDays} days`,
    },
  ]

  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    'name': 'Contact JodiMaker Support',
    'url': 'https://biodata-generator-eight.vercel.app/contact',
    'description': 'Contact JodiMaker customer support for marriage biodata orders, instant WhatsApp help, and assistance.',
  }

  return (
    <div style={{ minHeight: '80vh', padding: '4rem 1.5rem 5rem' }}>
      <SEO
        title="Contact Us & 24/7 Order Support"
        description="Got a question about your marriage biodata order, need a correction, or need WhatsApp support? We are here to help you."
        keywords="contact jodimaker, biodata customer support, marriage biodata assistance, shaadi biodata help"
        canonicalUrl="https://biodata-generator-eight.vercel.app/contact"
        schema={contactSchema}
      />
      <div className="container-md">
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 className="section-title" style={{ marginBottom: '0.875rem' }}>Contact Us</h1>
          <p className="section-subtitle" style={{ margin: '0 auto' }}>
            Got a question about your order, need a correction, or requesting a refund? We're here to help.
          </p>
        </div>

        <div className="contact-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '2.5rem', alignItems: 'start' }}>
          {/* Info panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {contactCards.map((item, i) => (
              <div key={i} className="glass-card" style={{ padding: '1.125rem', display: 'flex', alignItems: 'flex-start', gap: '0.875rem' }}>
                <div style={{
                  width: '42px', height: '42px', borderRadius: '11px', flexShrink: 0,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <i className={item.icon} style={{ fontSize: '1.125rem', color: item.iconColor }} />
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-family-display)', fontWeight: 600, fontSize: '0.9375rem', color: '#F1EFE7', marginBottom: '0.2rem' }}>
                    {item.title}
                  </div>
                  {item.link ? (
                    <a href={item.link} target={item.link.startsWith('http') ? '_blank' : undefined} rel="noreferrer" style={{ color: '#C8A951', fontSize: '0.875rem', fontWeight: 500, textDecoration: 'none' }}>
                      {item.info}
                    </a>
                  ) : (
                    <div style={{ color: '#C8A951', fontSize: '0.875rem', fontWeight: 500 }}>{item.info}</div>
                  )}
                  <div style={{ color: '#6B7280', fontSize: '0.8125rem' }}>{item.sub}</div>
                </div>
              </div>
            ))}

            <div className="glass-card" style={{ padding: '1rem', borderColor: 'rgba(200,169,81,0.2)' }}>
              <p style={{ color: '#9CA3AF', fontSize: '0.8125rem', lineHeight: 1.7, display: 'flex', gap: '0.5rem' }}>
                <i className="fa-solid fa-lightbulb" style={{ color: '#C8A951', flexShrink: 0, marginTop: '2px' }} />
                <span>For order-related questions, include the mobile number or email you used during payment. It helps us find your order faster.</span>
              </p>
            </div>
          </div>

          {/* Form */}
          <div className="glass-card" style={{ padding: '2rem' }}>
            {submitted ? (
              <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                <i className="fa-solid fa-circle-check" style={{ fontSize: '3rem', color: '#34D399', display: 'block', marginBottom: '1rem' }} />
                <h3 style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 700, fontSize: '1.25rem', color: '#F1EFE7', marginBottom: '0.5rem',
                }}>
                  Message Sent
                </h3>
                <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', marginBottom: '1.375rem' }}>
                  Thanks for reaching out. We'll get back to you within 24 hours.
                </p>
                <button className="btn-outline" onClick={() => setSubmitted(false)}>
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
                <h3 style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 600, fontSize: '1.0625rem', color: '#F1EFE7',
                }}>
                  Send a Message
                </h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
                  <div>
                    <label className="form-label">Your Name *</label>
                    <input className="form-input" name="name" value={form.name}
                      onChange={handleChange} placeholder="Rahul Sharma" required />
                  </div>
                  <div>
                    <label className="form-label">Email Address *</label>
                    <input className="form-input" type="email" name="email" value={form.email}
                      onChange={handleChange} placeholder="rahul@example.com" required />
                  </div>
                </div>

                <div>
                  <label className="form-label">Order ID (if applicable)</label>
                  <input className="form-input" name="orderId" value={form.orderId}
                    onChange={handleChange} placeholder="e.g. BM-20240001" />
                </div>

                <div>
                  <label className="form-label">Message *</label>
                  <textarea className="form-input" name="message" value={form.message}
                    onChange={handleChange}
                    placeholder="Describe your question, revision details, or refund request..."
                    rows={5} required style={{ resize: 'vertical', minHeight: '120px' }} />
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', fontSize: '1rem', padding: '0.875rem' }}>
                  <i className="fa-solid fa-paper-plane" />
                  Send Message
                </button>

                <p style={{ color: '#4B5563', fontSize: '0.8125rem', textAlign: 'center' }}>
                  We typically reply within 24 hours on working days.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

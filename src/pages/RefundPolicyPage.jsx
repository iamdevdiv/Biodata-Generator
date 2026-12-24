import { Link } from 'react-router-dom'
import usePublicSettings from '../hooks/usePublicSettings'
import SEO from '../components/SEO'

export default function RefundPolicyPage() {
  const { dataRetentionDays, siteTitle, supportEmail } = usePublicSettings()

  return (
    <div style={{ minHeight: '80vh', padding: '4rem 1.5rem 5rem' }}>
      <SEO
        title="Cancellation & Refund Policy"
        description={`Understand our straightforward cancellation and refund policy for marriage biodata downloads at ${siteTitle || 'JodiMaker'}.`}
        canonicalUrl="https://biodata-generator-eight.vercel.app/refund-policy"
      />
      <div className="container-md" style={{ maxWidth: '820px' }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 className="section-title" style={{ marginBottom: '0.875rem' }}>Cancellation &amp; Refund Policy</h1>
          <p className="section-subtitle" style={{ margin: '0 auto' }}>
            Last updated: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Content Box */}
        <div className="glass-card" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Key Rule Highlight Box */}
          <div style={{
            padding: '1.25rem 1.5rem',
            background: 'rgba(200, 169, 81, 0.08)',
            border: '1px solid rgba(200, 169, 81, 0.3)',
            borderRadius: '0.75rem',
          }}>
            <h3 style={{ fontSize: '1rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <i className="fa-solid fa-circle-check" /> Summary of Our Refund Rule
            </h3>
            <p style={{ color: '#F1EFE7', fontSize: '0.9375rem', lineHeight: 1.6, margin: 0 }}>
              You are eligible for a <strong>full refund for up to 7 days</strong> from the date of purchase, provided your final biodata files have <strong>not yet been delivered</strong> to you. Once files are delivered or downloaded, orders become non-refundable.
            </p>
          </div>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              1. 7-Day Refund Eligibility Window
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, marginBottom: '0.75rem' }}>
              You may cancel your order and request a 100% refund within <strong>7 days</strong> of placing your order under the following condition:
            </p>
            <ul style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, paddingLeft: '1.25rem', margin: 0 }}>
              <li style={{ marginBottom: '0.5rem' }}>
                Your order is still in <strong>pending</strong> or <strong>processing</strong> status and high-resolution biodata files (PDF / JPG) have not been delivered to your email/WhatsApp or downloaded.
              </li>
              <li>
                You decide to cancel before our design team has generated and sent your completed biodata.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              2. When Refunds Cannot Be Provided
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, marginBottom: '0.75rem' }}>
              Because our marriage biodatas are digital, customized files, refunds cannot be issued once:
            </p>
            <ul style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, paddingLeft: '1.25rem', margin: 0 }}>
              <li style={{ marginBottom: '0.5rem' }}>
                The high-resolution PDF or JPG files have already been generated and made available for download or dispatched to your email / WhatsApp.
              </li>
              <li style={{ marginBottom: '0.5rem' }}>
                More than 7 days have passed since the original payment date.
              </li>
              <li>
                You changed your mind after receiving the digital files.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              3. Free Corrections Instead of Cancellation
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              If you find any spelling mistake, incorrect contact information, photo alignment issue, or wish to update your qualification / job details after delivery, you do not need to request a refund. We provide <strong>free unlimited corrections for up to {dataRetentionDays} days</strong>. Simply contact our support with your updated details and Order ID.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              4. How to Request a Refund
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, marginBottom: '0.75rem' }}>
              You can request a refund before your files are delivered using either of the following methods:
            </p>
            <ul style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, paddingLeft: '1.25rem', margin: '0 0 0.75rem' }}>
              <li style={{ marginBottom: '0.65rem' }}>
                <strong>Via Contact Form:</strong> Go to our <Link to="/contact" style={{ color: '#C8A951', textDecoration: 'underline' }}>Contact Page</Link>, fill in your name and email, provide your <strong>Order ID</strong> (e.g. <code>JM-XXXXXX</code>), and state that you would like to request a cancellation/refund.
              </li>
              <li>
                <strong>Via Email:</strong> Send an email to <a href={`mailto:${supportEmail || 'support@biodatamaker.in'}`} style={{ color: '#C8A951', textDecoration: 'underline' }}>{supportEmail || 'support@biodatamaker.in'}</a> with the subject line <em>"Refund Request - [Your Order ID]"</em> and include the mobile number or email used during checkout.
              </li>
            </ul>
            <p style={{ color: '#9CA3AF', fontSize: '0.875rem', lineHeight: 1.6, margin: 0 }}>
              Our support team reviews requests within 24 hours and will confirm your refund eligibility.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              5. Refund Processing Timeline
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              Once approved, refunds are credited back to your original payment method (Bank Account, UPI, Card, or Net Banking) within <strong>5 to 7 business days</strong> as per standard banking settlement times.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              6. Contact Support
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              If you have any questions or need help with an ongoing order, reach out to us at{' '}
              <a href={`mailto:${supportEmail || 'support@biodatamaker.in'}`} style={{ color: '#C8A951', textDecoration: 'underline' }}>
                {supportEmail || 'support@biodatamaker.in'}
              </a>{' '}
              or visit our <Link to="/contact" style={{ color: '#C8A951', textDecoration: 'underline' }}>Contact Page</Link>.
            </p>
          </section>

        </div>

        {/* Navigation links */}
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem' }}>
          <Link to="/terms" className="btn-outline" style={{ fontSize: '0.875rem', padding: '0.6rem 1.25rem' }}>
            View Terms &amp; Conditions
          </Link>
          <Link to="/contact" className="btn-primary" style={{ fontSize: '0.875rem', padding: '0.6rem 1.25rem' }}>
            Contact Support
          </Link>
        </div>

      </div>
    </div>
  )
}

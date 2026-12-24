import { Link } from 'react-router-dom'
import usePublicSettings from '../hooks/usePublicSettings'
import SEO from '../components/SEO'

export default function PrivacyPage() {
  const { dataRetentionDays, siteTitle, supportEmail } = usePublicSettings()

  return (
    <div style={{ minHeight: '80vh', padding: '4rem 1.5rem 5rem' }}>
      <SEO
        title="Privacy Policy"
        description={`Learn how ${siteTitle || 'JodiMaker'} protects your personal data with automatic data deletion and SSL encryption.`}
        canonicalUrl="https://biodata-generator-eight.vercel.app/privacy"
      />
      <div className="container-md" style={{ maxWidth: '820px' }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 className="section-title" style={{ marginBottom: '0.875rem' }}>Privacy Policy</h1>
          <p className="section-subtitle" style={{ margin: '0 auto' }}>
            Last updated: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Content Box */}
        <div className="glass-card" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              1. Information We Collect
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, marginBottom: '0.75rem' }}>
              When creating a marriage biodata, you choose which details to provide. This typically includes:
            </p>
            <ul style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, paddingLeft: '1.25rem', margin: 0 }}>
              <li style={{ marginBottom: '0.5rem' }}>
                <strong>Personal Details:</strong> Full name, date of birth, height, marital status, caste/community, education, occupation, and family background.
              </li>
              <li style={{ marginBottom: '0.5rem' }}>
                <strong>Contact &amp; Delivery Details:</strong> Mobile number, email address, and payment confirmation.
              </li>
              <li>
                <strong>Photographs:</strong> Profile images uploaded voluntarily for biodata layout formatting.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              2. How We Use Your Information
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              We use your information exclusively to format, generate, and deliver your requested marriage biodata files, and to assist you with free revisions within your retention period. <strong>We do not sell, rent, or trade your personal information to third parties or telemarketers.</strong>
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              3. Automatic Data Deletion &amp; Retention
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              To protect your privacy, all personal details and uploaded biodata photographs are temporarily retained for <strong>{dataRetentionDays} days</strong> to allow you to request free corrections. After {dataRetentionDays} days, personal biodata snapshots and files are automatically purged from our servers.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              4. Payment Security
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              All online payments are securely processed through Razorpay using industry-standard 256-bit SSL encryption. {siteTitle} does not store or process your credit card numbers, debit card PINs, or bank passwords.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              5. Contact Us
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              If you have any questions or would like your biodata records deleted before the {dataRetentionDays}-day period, please email{' '}
              <a href={`mailto:${supportEmail || 'support@biodatamaker.in'}`} style={{ color: '#C8A951', textDecoration: 'underline' }}>
                {supportEmail || 'support@biodatamaker.in'}
              </a>.
            </p>
          </section>

        </div>

      </div>
    </div>
  )
}

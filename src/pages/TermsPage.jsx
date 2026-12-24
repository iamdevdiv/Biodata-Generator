import { Link } from 'react-router-dom'
import usePublicSettings from '../hooks/usePublicSettings'
import SEO from '../components/SEO'

export default function TermsPage() {
  const { dataRetentionDays, siteTitle, supportEmail } = usePublicSettings()

  return (
    <div style={{ minHeight: '80vh', padding: '4rem 1.5rem 5rem' }}>
      <SEO
        title="Terms and Conditions"
        description={`Read the terms and conditions for using ${siteTitle || 'JodiMaker'} online marriage biodata creation services.`}
        canonicalUrl="https://biodata-generator-eight.vercel.app/terms"
      />
      <div className="container-md" style={{ maxWidth: '820px' }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <h1 className="section-title" style={{ marginBottom: '0.875rem' }}>Terms &amp; Conditions</h1>
          <p className="section-subtitle" style={{ margin: '0 auto' }}>
            Last updated: {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>

        {/* Content Box */}
        <div className="glass-card" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              1. Overview &amp; Acceptance
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              By accessing and using {siteTitle} (the "Service"), you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, please do not use our website or services.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              2. Nature of the Service
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              {siteTitle} provides design templates and formatting tools to help users create customized marriage biodatas in PDF and JPG formats. We provide design and layout services; we do not provide matchmaking, profile verification, or matrimonial background checks.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              3. User Responsibilities &amp; Content Accuracy
            </h2>
            <ul style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, paddingLeft: '1.25rem', margin: 0 }}>
              <li style={{ marginBottom: '0.5rem' }}>
                You are solely responsible for ensuring the accuracy and truthfulness of the personal, educational, professional, and family details you enter.
              </li>
              <li style={{ marginBottom: '0.5rem' }}>
                You confirm that you have obtained consent from the individual whose biodata or photograph is being submitted.
              </li>
              <li>
                You agree not to upload offensive, fraudulent, or copyrighted material without permission.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              4. Pricing, Payments &amp; Delivery
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, marginBottom: '0.75rem' }}>
              We offer both free templates and premium paid templates. Prices are clearly displayed before purchase in Indian Rupees (INR).
            </p>
            <ul style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7, paddingLeft: '1.25rem', margin: 0 }}>
              <li style={{ marginBottom: '0.5rem' }}>
                <strong>Razorpay Payments:</strong> Paid orders processed via Razorpay generate instant high-resolution download links upon payment confirmation.
              </li>
              <li>
                <strong>Manual UPI / Test Orders:</strong> Completed orders are processed and shared to your provided contact number or email within 24 hours.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              5. Free Corrections &amp; Revisions
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              We offer free text and layout corrections for up to <strong>{dataRetentionDays} days</strong> after your order is placed. If you need to change a spelling, phone number, salary, or photo adjustment, contact our support team with your Order ID and we will update your files at no extra charge.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              6. Data Retention &amp; Privacy
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              To protect your personal information, customer form details and generated files are stored securely and automatically scheduled for cleanup {dataRetentionDays} days after delivery. We do not sell or rent your personal data to third-party telemarketers.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              7. Intellectual Property
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              The layout designs, website graphics, code, and branding belong to {siteTitle}. You are granted a personal license to download, print, share, and distribute your finalized biodata for personal matrimonial purposes.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              8. Limitation of Liability
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              {siteTitle} is not liable for any matrimonial outcomes, proposals, or disputes arising from the use of biodatas created on our platform. Our total liability for any service-related claim will not exceed the amount you paid for the specific order.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: '1.25rem', color: '#C8A951', fontWeight: 600, marginBottom: '0.75rem' }}>
              9. Contact Us
            </h2>
            <p style={{ color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              For any questions regarding these terms, please contact us at{' '}
              <a href={`mailto:${supportEmail || 'support@biodatamaker.in'}`} style={{ color: '#C8A951', textDecoration: 'underline' }}>
                {supportEmail || 'support@biodatamaker.in'}
              </a>{' '}
              or visit our <Link to="/contact" style={{ color: '#C8A951', textDecoration: 'underline' }}>Contact Page</Link>.
            </p>
          </section>

        </div>

        {/* Navigation links */}
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem' }}>
          <Link to="/refund-policy" className="btn-outline" style={{ fontSize: '0.875rem', padding: '0.6rem 1.25rem' }}>
            View Refund Policy
          </Link>
          <Link to="/templates" className="btn-primary" style={{ fontSize: '0.875rem', padding: '0.6rem 1.25rem' }}>
            Explore Templates
          </Link>
        </div>

      </div>
    </div>
  )
}

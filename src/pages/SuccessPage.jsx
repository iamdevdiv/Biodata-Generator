import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import usePublicSettings from '../hooks/usePublicSettings'
import SEO from '../components/SEO'
import { API } from '../config/api'

export default function SuccessPage() {
  const location = useLocation()
  const orderId = location.state?.orderId
  const orderKey = location.state?.orderKey
  const initialMode = location.state?.paymentMode || (location.state?.isTest ? 'test' : location.state?.manual ? 'manual' : null)
  const initialPhone = location.state?.customerPhone
  const initialEmail = location.state?.customerEmail
  const initialReferralCode = location.state?.referralCode

  const [order, setOrder] = useState(null)
  const [referral, setReferral] = useState(initialReferralCode ? { code: initialReferralCode, amount: 50 } : null)
  const [loading, setLoading] = useState(Boolean(orderId))
  const [copied, setCopied] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const { dataRetentionDays, siteTitle } = usePublicSettings()

  useEffect(() => {
    if (!orderId) return

    const fetchOrder = async () => {
      try {
        const res = await fetch(`${API}/orders/public/${orderId}?key=${orderKey || ''}`)
        if (res.ok) {
          const data = await res.json()
          setOrder(data.order)
          if (data.referral) setReferral(data.referral)
        }
      } catch (err) {
        console.warn('Could not load order details:', err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchOrder()
    const timer = setInterval(fetchOrder, 4000)
    return () => clearInterval(timer)
  }, [orderId, orderKey])

  const paymentMode = order?.paymentMode || initialMode || 'manual'
  const isRazorpay = paymentMode === 'razorpay'
  const customerPhone = order?.customerPhone || initialPhone
  const customerEmail = order?.customerEmail || initialEmail
  const hasDownloads = Boolean(order?.biodataPdfUrl || order?.biodataJpgUrl)

  const copyOrderId = () => {
    if (!orderId) return
    navigator.clipboard.writeText(orderId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const copyRefCode = () => {
    if (!referral?.code) return
    navigator.clipboard.writeText(referral.code)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2500)
  }

  const copyRefLink = () => {
    if (!referral?.code) return
    const link = `${window.location.origin}/create?ref=${referral.code}`
    navigator.clipboard.writeText(link)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2500)
  }

  const refReward = referral?.amount || 50
  const refCode = referral?.code
  const shareText = `Hey! I just created my marriage biodata on ${siteTitle}. Use my referral code *${refCode || ''}* to get ₹${refReward} off your order: ${typeof window !== 'undefined' ? window.location.origin : ''}/create?ref=${refCode || ''}`
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`

  return (
    <div style={{
      minHeight: '80vh',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '4rem 1.5rem',
    }}>
      <SEO
        title="Order Success"
        description="Your marriage biodata has been generated successfully."
        noIndex={true}
      />
      <div style={{ maxWidth: '540px', width: '100%', textAlign: 'center' }}>
        
        {/* Top Checkmark Circle */}
        <div style={{
          width: '84px', height: '84px', borderRadius: '50%',
          background: 'rgba(52,211,153,0.12)',
          border: '2px solid rgba(52,211,153,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 1.5rem',
          boxShadow: '0 0 40px rgba(52,211,153,0.2)',
        }}>
          <i className="fa-solid fa-check" style={{ fontSize: '2.25rem', color: '#34D399' }} />
        </div>

        {/* Title & Subtitle */}
        {isRazorpay ? (
          <>
            <h1 style={{
              fontFamily: 'var(--font-family-display)',
              fontWeight: 700, fontSize: '1.875rem', color: '#F1EFE7',
              marginBottom: '0.625rem',
            }}>
              Payment Successful!
            </h1>
            <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', lineHeight: 1.65, marginBottom: '1.75rem' }}>
              Thank you for your order! Your marriage biodata has been generated. You can download your high-resolution files below.
            </p>
          </>
        ) : (
          <>
            <h1 style={{
              fontFamily: 'var(--font-family-display)',
              fontWeight: 700, fontSize: '1.875rem', color: '#F1EFE7',
              marginBottom: '0.625rem',
            }}>
              Order Received!
            </h1>
            <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', lineHeight: 1.65, marginBottom: '1.75rem' }}>
              Thank you for placing your order! Our team has received your details and is preparing your personalized marriage biodata.
            </p>
          </>
        )}

        {/* Order ID Pill */}
        {orderId && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.75rem',
            padding: '0.55rem 1.25rem',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(200,169,81,0.2)',
            borderRadius: '999px',
            marginBottom: '1.75rem',
          }}>
            <span style={{ color: '#9CA3AF', fontSize: '0.8125rem' }}>Order ID:</span>
            <span style={{
              fontFamily: 'var(--font-family-sans)',
              fontWeight: 700, fontSize: '0.9375rem', color: '#C8A951',
              letterSpacing: '0.05em',
            }}>
              {orderId}
            </span>
            <button
              type="button"
              onClick={copyOrderId}
              style={{
                background: 'transparent',
                border: 'none',
                color: copied ? '#34D399' : '#9CA3AF',
                cursor: 'pointer',
                fontSize: '0.8125rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                padding: '0 0.25rem',
              }}
              title="Copy Order ID"
            >
              <i className={copied ? 'fa-solid fa-check' : 'fa-regular fa-copy'} />
              <span style={{ fontSize: '0.75rem' }}>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        )}

        {/* ─── CASE 1: Razorpay Instant Downloads ─── */}
        {isRazorpay && orderId && (
          <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '1.5rem', textAlign: 'left' }}>
            {hasDownloads ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#34D399', fontSize: '0.9375rem', marginBottom: '1rem', fontWeight: 600 }}>
                  <i className="fa-solid fa-circle-check" />
                  <span>Your biodata files are ready for instant download!</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {order.biodataPdfUrl && (
                    <a
                      href={order.biodataPdfUrl}
                      download={`Biodata-${orderId}.pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary"
                      style={{ fontSize: '0.875rem', padding: '0.75rem 1rem', textDecoration: 'none', justifyContent: 'center' }}
                    >
                      <i className="fa-solid fa-file-pdf" /> Download PDF
                    </a>
                  )}
                  {order.biodataJpgUrl && (
                    <a
                      href={order.biodataJpgUrl}
                      download={`Biodata-${orderId}.jpg`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline"
                      style={{ fontSize: '0.875rem', padding: '0.75rem 1rem', textDecoration: 'none', justifyContent: 'center' }}
                    >
                      <i className="fa-solid fa-file-image" /> Download JPG
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#9CA3AF', fontSize: '0.875rem', padding: '0.5rem 0' }}>
                <i className="fa-solid fa-spinner fa-spin" style={{ color: '#C8A951', fontSize: '1.1rem' }} />
                <span>
                  {loading ? 'Fetching order details…' : 'Generating your high-resolution files. This will only take a moment…'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ─── CASE 2: Manual or Test Mode (24-Hour Delivery Notice, NO status badge) ─── */}
        {!isRazorpay && (
          <div className="glass-card" style={{
            padding: '1.5rem',
            marginBottom: '1.5rem',
            textAlign: 'left',
            background: 'linear-gradient(135deg, rgba(200,169,81,0.08) 0%, rgba(19,15,42,0.9) 100%)',
            border: '1px solid rgba(200,169,81,0.3)',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.875rem', marginBottom: '1.25rem' }}>
              <div style={{
                width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                background: 'rgba(200,169,81,0.15)',
                border: '1px solid rgba(200,169,81,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <i className="fa-solid fa-clock" style={{ color: '#C8A951', fontSize: '1.1rem' }} />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#F1EFE7', marginBottom: '0.25rem' }}>
                  Delivery Within 24 Hours
                </h3>
                <p style={{ color: '#D1D5DB', fontSize: '0.875rem', lineHeight: 1.55 }}>
                  Your biodata files will be shared to your provided mobile number or email within <strong>24 hours</strong>.
                </p>
              </div>
            </div>

            {(customerPhone || customerEmail) && (
              <div style={{
                padding: '0.875rem 1rem',
                background: 'rgba(0,0,0,0.25)',
                borderRadius: '0.5rem',
                border: '1px solid rgba(255,255,255,0.06)',
                fontSize: '0.8125rem',
              }}>
                <div style={{ color: '#9CA3AF', marginBottom: '0.35rem', fontWeight: 500 }}>
                  Files will be delivered to:
                </div>
                {customerPhone && (
                  <div style={{ color: '#F1EFE7', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                    <i className="fa-solid fa-phone" style={{ color: '#C8A951', fontSize: '0.75rem' }} />
                    <span>{customerPhone}</span>
                  </div>
                )}
                {customerEmail && (
                  <div style={{ color: '#F1EFE7', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <i className="fa-solid fa-envelope" style={{ color: '#C8A951', fontSize: '0.75rem' }} />
                    <span>{customerEmail}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ─── REFERRAL PROGRAM CARD (All Payment Modes) ─── */}
        {refCode && (
          <div className="glass-card" style={{
            padding: '1.6rem',
            marginBottom: '1.5rem',
            textAlign: 'left',
            background: 'linear-gradient(135deg, rgba(200,169,81,0.12) 0%, rgba(19,15,42,0.95) 100%)',
            border: '1px solid rgba(200,169,81,0.35)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: 'rgba(200,169,81,0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#C8A951',
                fontSize: '1rem',
              }}>
                <i className="fa-solid fa-gift" />
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#C8A951' }}>
                  Refer &amp; Earn Rewards
                </div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#F1EFE7', margin: 0 }}>
                  Earn ₹{refReward} for every friend you refer!
                </h3>
              </div>
            </div>

            <p style={{ color: '#D1D5DB', fontSize: '0.85rem', lineHeight: 1.55, marginBottom: '1.1rem' }}>
              Share your referral code. Your friends get <strong>₹{refReward} off</strong> their order, and you earn <strong>₹{refReward} cash</strong> directly to your UPI account!
            </p>

            {/* Code Box & Copy */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'rgba(0,0,0,0.4)',
              border: '1px solid rgba(200,169,81,0.25)',
              borderRadius: '0.5rem',
              padding: '0.6rem 0.85rem',
              marginBottom: '0.85rem',
            }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Your Referral Code
                </div>
                <div style={{
                  fontFamily: 'monospace',
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: '#C8A951',
                  letterSpacing: '0.08em',
                }}>
                  {refCode}
                </div>
              </div>
              <button
                type="button"
                onClick={copyRefCode}
                className="btn-outline"
                style={{ fontSize: '0.75rem', padding: '0.4rem 0.75rem', minWidth: '85px', textAlign: 'center' }}
              >
                <i className={copiedCode ? "fa-solid fa-check" : "fa-regular fa-copy"} style={{ marginRight: '0.35rem' }} />
                {copiedCode ? 'Copied' : 'Copy Code'}
              </button>
            </div>

            {/* Action Buttons: WhatsApp & Copy Link */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                  background: '#25D366',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.8125rem',
                  padding: '0.6rem 0.75rem',
                  borderRadius: '0.45rem',
                  textDecoration: 'none',
                  transition: 'opacity 0.2s',
                }}
              >
                <i className="fa-brands fa-whatsapp" style={{ fontSize: '1rem' }} />
                <span>Share WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={copyRefLink}
                className="btn-outline"
                style={{
                  fontSize: '0.8125rem',
                  padding: '0.6rem 0.75rem',
                  justifyContent: 'center',
                }}
              >
                <i className={copiedLink ? "fa-solid fa-check" : "fa-solid fa-link"} style={{ marginRight: '0.35rem' }} />
                {copiedLink ? 'Link Copied!' : 'Copy Link'}
              </button>
            </div>

            <div style={{ textAlign: 'center', marginTop: '0.85rem' }}>
              <Link to={`/payout?code=${encodeURIComponent(refCode)}`} style={{ color: '#C8A951', fontSize: '0.8125rem', fontWeight: 600, textDecoration: 'none' }}>
                Track your referral rewards &amp; claim UPI payouts →
              </Link>
            </div>
          </div>
        )}

        {/* What happens next Box */}
        <div className="glass-card" style={{ padding: '1.625rem', textAlign: 'left', marginBottom: '2rem' }}>
          <p style={{
            fontFamily: 'var(--font-family-display)',
            fontWeight: 600, fontSize: '0.9375rem', color: '#F1EFE7',
            marginBottom: '1.125rem', textAlign: 'center',
          }}>
            What happens next
          </p>
          {(isRazorpay ? [
            { icon: 'fa-solid fa-bolt', label: 'High-resolution files generated immediately' },
            { icon: 'fa-solid fa-paper-plane', label: customerEmail ? `Copy sent to ${customerEmail}` : 'PDF & JPG accessible for download right here' },
            { icon: 'fa-solid fa-pen', label: `Free layout corrections within ${dataRetentionDays} days` },
          ] : [
            { icon: 'fa-solid fa-clipboard-check', label: 'Our design team verifies your order details' },
            { icon: 'fa-solid fa-palette', label: 'Biodata is custom formatted in high resolution' },
            { icon: 'fa-solid fa-paper-plane', label: 'PDF & JPG delivered to your phone / email within 24 hours' },
            { icon: 'fa-solid fa-pen', label: `Free layout corrections within ${dataRetentionDays} days` },
          ]).map((item, i, arr) => (
            <div key={i} style={{
              display: 'flex', gap: '0.875rem', alignItems: 'center',
              marginBottom: i < arr.length - 1 ? '0.875rem' : 0,
            }}>
              <div style={{
                width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
                background: 'rgba(200,169,81,0.1)',
                border: '1px solid rgba(200,169,81,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <i className={item.icon} style={{ fontSize: '0.9375rem', color: '#C8A951' }} />
              </div>
              <span style={{ color: '#D1D5DB', fontSize: '0.9rem' }}>{item.label}</span>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '0.875rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <Link to="/" className="btn-primary" style={{ padding: '0.75rem 1.625rem' }}>
            Back to Home
          </Link>
          <Link to="/contact" className="btn-outline" style={{ padding: '0.75rem 1.625rem' }}>
            Contact Support
          </Link>
        </div>

        <p style={{ color: '#4B5563', fontSize: '0.8125rem' }}>
          Questions or urgent assistance? Email{' '}
          <a href="mailto:support@biodatamaker.in" style={{ color: '#C8A951' }}>
            support@biodatamaker.in
          </a>
        </p>
      </div>
    </div>
  )
}

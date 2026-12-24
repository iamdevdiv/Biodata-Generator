import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import usePublicSettings from '../hooks/usePublicSettings'
import useToast from '../hooks/useToast'
import SEO from '../components/SEO'
import { API } from '../config/api'

export default function PayoutRequestPage() {
  const [searchParams] = useSearchParams()
  const [searchQuery, setSearchQuery] = useState(searchParams.get('code') || searchParams.get('phone') || searchParams.get('email') || '')
  
  const [referral, setReferral] = useState(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const { siteTitle } = usePublicSettings()
  const { toast } = useToast()

  // Payout Form State
  const [upiId, setUpiId] = useState('')
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [submittingPayout, setSubmittingPayout] = useState(false)

  const handleLookup = async (e, forcedQuery) => {
    if (e) e.preventDefault()
    const term = (forcedQuery || searchQuery).trim()
    if (!term) return

    setLoading(true)

    try {
      const res = await fetch(`${API}/referral/my?query=${encodeURIComponent(term)}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'No referral account found matching your details.')
      setReferral(data)
      setWithdrawAmount(data.pendingAmount || '')
      toast.success(`Referral account found for ${data.ownerName}!`)
    } catch (err) {
      setReferral(null)
      toast.error(err.message || 'No referral account found')
    } finally {
      setLoading(false)
    }
  }

  // Auto-search if URL has code/phone/email
  useEffect(() => {
    const initial = searchParams.get('code') || searchParams.get('phone') || searchParams.get('email')
    if (initial) {
      handleLookup(null, initial)
    }
  }, [])

  const handlePayoutSubmit = async (e) => {
    e.preventDefault()
    if (!referral) return

    setSubmittingPayout(true)

    try {
      const res = await fetch(`${API}/referral/request-payout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: referral.code,
          phone: referral.ownerPhone,
          email: referral.ownerEmail,
          upiId: upiId.trim(),
          amount: Number(withdrawAmount) || referral.pendingAmount,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not submit payout request.')

      const successMsg = data.message || 'Payout request submitted successfully!'
      toast.success(successMsg)
      setUpiId('')
      
      // Refresh referral account data
      const updated = await fetch(`${API}/referral/my?query=${encodeURIComponent(referral.code)}`)
      const updatedData = await updated.json()
      if (updated.ok) {
        setReferral(updatedData)
        setWithdrawAmount(updatedData.pendingAmount || '')
      }
    } catch (err) {
      toast.error(err.message || 'Failed to submit payout request')
    } finally {
      setSubmittingPayout(false)
    }
  }

  const copyReferralLink = async () => {
    if (!referral) return
    const link = `${window.location.origin}/create?ref=${referral.code}`
    await navigator.clipboard?.writeText(link)
    setCopied(true)
    toast.success('Referral link copied to clipboard!')
    setTimeout(() => setCopied(false), 2000)
  }

  const shareOnWhatsApp = () => {
    if (!referral) return
    const link = `${window.location.origin}/create?ref=${referral.code}`
    const text = encodeURIComponent(`Hey! I just created my marriage biodata on ${siteTitle}. Use my referral code *${referral.code}* to get ₹${referral.referralAmount || 50} off your order: ${link}`)
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank')
  }

  return (
    <div style={{ minHeight: '80vh', padding: '3.5rem 1.5rem 5rem' }}>
      <SEO
        title="Claim Your Referral UPI Payout"
        description="Withdraw your JodiMaker referral reward earnings directly to your UPI ID (Google Pay, PhonePe, Paytm)."
        noIndex={true}
      />
      <div className="container-md" style={{ maxWidth: '780px' }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <span style={{ color: '#C8A951', fontSize: '0.8125rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            {siteTitle} Referral Rewards
          </span>
          <h1 className="section-title" style={{ marginTop: '0.5rem', marginBottom: '0.75rem' }}>
            Claim Your Referral Payouts
          </h1>
          <p className="section-subtitle" style={{ margin: '0 auto', maxWidth: '580px' }}>
            Track your reward balance and withdraw your earnings directly to your UPI ID (Google Pay, PhonePe, Paytm, BHIM).
          </p>
        </div>

        {/* Step 1: Lookup Form */}
        <div className="glass-card" style={{ padding: '1.75rem', marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-family-display)', color: '#F1EFE7', fontSize: '1.15rem', marginBottom: '0.4rem', fontWeight: 700 }}>
            Find Your Referral Account
          </h2>
          <p style={{ color: '#9CA3AF', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
            Enter the <strong>mobile number</strong>, <strong>email address</strong>, or <strong>referral code</strong> used for your order.
          </p>

          <form onSubmit={handleLookup} style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <input
              className="form-input"
              required
              placeholder="e.g. 9876543210, your@email.com, or SAND50"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ flex: '1 1 260px' }}
            />
            <button
              className="btn-primary"
              disabled={loading || !searchQuery.trim()}
              type="submit"
              style={{ padding: '0.65rem 1.4rem', whiteSpace: 'nowrap' }}
            >
              {loading ? (
                <><i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.4rem' }} /> Checking...</>
              ) : (
                <><i className="fa-solid fa-magnifying-glass" style={{ marginRight: '0.4rem' }} /> Check Balance</>
              )}
            </button>
          </form>
        </div>

        {/* Step 2: Account Details & Balance Card */}
        {referral && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            
            {/* Balance Overview Card */}
            <div className="glass-card" style={{ padding: '1.75rem', position: 'relative', overflow: 'hidden' }}>
              <div style={{
                position: 'absolute',
                top: 0,
                right: 0,
                width: '180px',
                height: '180px',
                background: 'radial-gradient(circle, rgba(200,169,81,0.15) 0%, rgba(0,0,0,0) 70%)',
                pointerEvents: 'none',
              }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                    Referral Account Holder
                  </div>
                  <div style={{ color: '#F1EFE7', fontSize: '1.2rem', fontWeight: 700, fontFamily: 'var(--font-family-display)', marginTop: '0.2rem' }}>
                    {referral.ownerName}
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '0.8125rem' }}>
                    {referral.ownerPhone} {referral.ownerEmail ? `· ${referral.ownerEmail}` : ''}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}>
                    Your Referral Code
                  </div>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'rgba(200,169,81,0.12)',
                    border: '1px solid rgba(200,169,81,0.3)',
                    padding: '0.3rem 0.75rem',
                    borderRadius: '6px',
                    color: '#C8A951',
                    fontWeight: 800,
                    fontFamily: 'monospace',
                    fontSize: '1.15rem',
                    letterSpacing: '0.06em',
                    marginTop: '0.25rem',
                  }}>
                    {referral.code}
                  </div>
                </div>
              </div>

              {/* Earnings Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '1rem',
                padding: '1.2rem',
                background: 'rgba(0,0,0,0.2)',
                borderRadius: '0.65rem',
                border: '1px solid rgba(255,255,255,0.04)',
                marginBottom: '1.25rem',
              }}>
                <div>
                  <div style={{ color: '#9CA3AF', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Available Balance</div>
                  <div style={{ color: '#34D399', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-family-display)' }}>
                    ₹{referral.pendingAmount}
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '0.7rem' }}>Eligible for withdrawal</div>
                </div>

                <div>
                  <div style={{ color: '#9CA3AF', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Pending Clearance</div>
                  <div style={{ color: '#F59E0B', fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-family-display)' }}>
                    ₹{referral.pendingClearance || 0}
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '0.7rem' }}>Credited upon delivery</div>
                </div>

                <div>
                  <div style={{ color: '#9CA3AF', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Total Earned</div>
                  <div style={{ color: '#F1EFE7', fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
                    ₹{referral.totalEarned}
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '0.7rem' }}>Delivered orders</div>
                </div>

                <div>
                  <div style={{ color: '#9CA3AF', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Total Paid Out</div>
                  <div style={{ color: '#7DD3FC', fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
                    ₹{referral.paidAmount}
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '0.7rem' }}>Transferred to UPI</div>
                </div>

                <div>
                  <div style={{ color: '#9CA3AF', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Friends Referred</div>
                  <div style={{ color: '#C8A951', fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
                    {referral.redeemedCount}
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '0.7rem' }}>Orders placed</div>
                </div>
              </div>

              {/* Share actions */}
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={shareOnWhatsApp}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: '#25D366',
                    color: '#072E15',
                    fontWeight: 700,
                    fontSize: '0.8125rem',
                    padding: '0.5rem 1rem',
                    borderRadius: '0.375rem',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <i className="fa-brands fa-whatsapp" style={{ fontSize: '1rem' }} /> Share on WhatsApp
                </button>
                <button
                  type="button"
                  onClick={copyReferralLink}
                  className="btn-outline"
                  style={{ fontSize: '0.8125rem', padding: '0.5rem 0.875rem' }}
                >
                  <i className={copied ? "fa-solid fa-check" : "fa-regular fa-copy"} style={{ marginRight: '0.35rem' }} />
                  {copied ? 'Link Copied!' : 'Copy Referral Link'}
                </button>
              </div>
            </div>

            {/* Step 3: Request Payout Form */}
            <div className="glass-card" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                <i className="fa-solid fa-mobile-screen" style={{ color: '#C8A951', fontSize: '1.1rem' }} />
                <h3 style={{ fontFamily: 'var(--font-family-display)', color: '#F1EFE7', fontSize: '1.15rem', margin: 0, fontWeight: 700 }}>
                  Request UPI Withdrawal
                </h3>
              </div>
              <p style={{ color: '#9CA3AF', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
                Enter your UPI ID. We will transfer your referral earnings directly to your bank account via UPI.
              </p>

              {referral.pendingAmount > 0 ? (
                <form onSubmit={handlePayoutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: '1rem' }}>
                    <div>
                      <label className="form-label">UPI ID (VPA) *</label>
                      <input
                        className="form-input"
                        required
                        placeholder="e.g. 9876543210@paytm, name@okhdfcbank"
                        value={upiId}
                        onChange={e => setUpiId(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="form-label">Withdrawal Amount (₹)</label>
                      <input
                        className="form-input"
                        required
                        type="number"
                        min="1"
                        max={referral.pendingAmount}
                        value={withdrawAmount}
                        onChange={e => setWithdrawAmount(e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginTop: '0.25rem' }}>
                    <div style={{ color: '#6B7280', fontSize: '0.78rem' }}>
                      <i className="fa-solid fa-shield-halved" style={{ marginRight: '0.3rem', color: '#34D399' }} />
                      Direct transfer to UPI · Usually processed within 24-48 hours
                    </div>
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={submittingPayout || !upiId.trim()}
                      style={{ padding: '0.65rem 1.5rem', fontSize: '0.875rem' }}
                    >
                      {submittingPayout ? (
                        <><i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.4rem' }} /> Submitting...</>
                      ) : (
                        <><i className="fa-solid fa-paper-plane" style={{ marginRight: '0.4rem' }} /> Request ₹{withdrawAmount || referral.pendingAmount} Payout</>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{
                  padding: '1.25rem',
                  background: 'rgba(255,255,255,0.02)',
                  borderRadius: '0.5rem',
                  border: '1px solid rgba(255,255,255,0.06)',
                  textAlign: 'center',
                }}>
                  <div style={{ color: '#9CA3AF', fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                    You currently have <strong>₹0</strong> in available pending credit.
                  </div>
                  <div style={{ color: '#6B7280', fontSize: '0.8125rem' }}>
                    Share your referral code <strong style={{ color: '#C8A951' }}>{referral.code}</strong> with friends. When they create their biodata, you'll earn ₹{referral.referralAmount || 50} per order!
                  </div>
                </div>
              )}
            </div>

            {/* Step 4: Referral Activity / Redemptions */}
            {referral.redemptions && referral.redemptions.length > 0 && (
              <div className="glass-card" style={{ padding: '1.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h3 style={{ fontFamily: 'var(--font-family-display)', color: '#F1EFE7', fontSize: '1.1rem', margin: 0, fontWeight: 700 }}>
                    Referral Orders &amp; Reward Clearance
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: '#9CA3AF' }}>
                    Rewards unlock immediately once the order is delivered
                  </span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', textAlign: 'left' }}>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Order</th>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Friend / Customer</th>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Reward</th>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Delivery Status</th>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {referral.redemptions.map((r, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '0.75rem', color: '#C8A951', fontFamily: 'monospace', fontSize: '0.85rem', fontWeight: 600 }}>
                            {r.orderNumber}
                          </td>
                          <td style={{ padding: '0.75rem', color: '#F1EFE7', fontSize: '0.85rem' }}>
                            {r.customerName}
                          </td>
                          <td style={{ padding: '0.75rem', color: r.status === 'credited' ? '#34D399' : '#F59E0B', fontWeight: 700, fontSize: '0.9rem' }}>
                            ₹{r.rewardAmount}
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              fontSize: '0.75rem',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '4px',
                              fontWeight: 600,
                              background: r.status === 'credited' ? 'rgba(52,211,153,0.12)' : (r.status === 'pending' ? 'rgba(245,158,11,0.12)' : 'rgba(248,113,113,0.12)'),
                              color: r.status === 'credited' ? '#34D399' : (r.status === 'pending' ? '#F59E0B' : '#F87171'),
                            }}>
                              {r.status === 'credited' ? '✓ Delivered (Unlocked)' : (r.status === 'pending' ? '⏳ In Delivery (Pending Clearance)' : 'Cancelled')}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem', color: '#6B7280', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                            {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Step 5: Payout Request History */}
            {referral.payouts && referral.payouts.length > 0 && (
              <div className="glass-card" style={{ padding: '1.75rem' }}>
                <h3 style={{ fontFamily: 'var(--font-family-display)', color: '#F1EFE7', fontSize: '1.1rem', marginBottom: '1rem', fontWeight: 700 }}>
                  Payout Request History
                </h3>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', textAlign: 'left' }}>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Amount</th>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>UPI ID</th>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Status</th>
                        <th style={{ padding: '0.6rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', textTransform: 'uppercase' }}>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {referral.payouts.map((p, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                          <td style={{ padding: '0.75rem', color: '#34D399', fontWeight: 700, fontSize: '0.9rem' }}>
                            ₹{p.amount}
                          </td>
                          <td style={{ padding: '0.75rem', color: '#F1EFE7', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                            {p.upiId}
                          </td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              fontSize: '0.75rem',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '4px',
                              fontWeight: 600,
                              background: p.status === 'paid' ? 'rgba(52,211,153,0.12)' : 'rgba(245,158,11,0.12)',
                              color: p.status === 'paid' ? '#34D399' : '#F59E0B',
                            }}>
                              {p.status === 'paid' ? 'Paid' : 'Pending Review'}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem', color: '#6B7280', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                            {new Date(p.requestedAt).toLocaleDateString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  )
}

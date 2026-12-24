import { useState } from 'react'
import { Link } from 'react-router-dom'
import usePublicSettings from '../hooks/usePublicSettings'
import useToast from '../hooks/useToast'
import SEO from '../components/SEO'
import { API } from '../config/api'

export default function ReferralPage() {
  const [contact, setContact] = useState('')
  const [referral, setReferral] = useState(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const { siteTitle, settings } = usePublicSettings()
  const { toast } = useToast()

  const referralReward = settings?.referralAmount || 50

  async function lookup(e) {
    e.preventDefault()
    setLoading(true)
    setReferral(null)
    try {
      const key = contact.includes('@') ? 'email' : 'phone'
      const res = await fetch(`${API}/referral/my?${key}=${encodeURIComponent(contact.trim())}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not find a referral account')
      setReferral(data)
      toast.success(`Referral account found for ${data.ownerName || 'User'}!`)
    } catch (err) {
      toast.error(err.message || 'Could not find a referral account')
    } finally {
      setLoading(false)
    }
  }

  async function copyLink() {
    const link = `${window.location.origin}/create?ref=${referral.code}`
    await navigator.clipboard?.writeText(link)
    setCopied(true)
    toast.success('Referral link copied to clipboard!')
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div style={{ minHeight: '78vh', padding: '4rem 1.5rem 5rem' }}>
      <SEO
        title={`Refer & Earn ₹${referralReward} Cash Rewards | JodiMaker`}
        description={`Share your JodiMaker referral code. Your friends receive ₹${referralReward} discount, and you earn ₹${referralReward} instant reward payout via UPI.`}
        keywords="jodimaker referral rewards, refer and earn, biodata discount code, earn upi cash referral"
        canonicalUrl="https://biodata-generator-eight.vercel.app/referral"
      />
      <div className="container-md" style={{ maxWidth: '760px' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <span style={{ color: '#C8A951', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>{siteTitle} rewards</span>
          <h1 className="section-title" style={{ marginTop: '0.5rem', marginBottom: '0.8rem' }}>Refer a Friend & Earn ₹{referralReward}</h1>
          <p className="section-subtitle" style={{ margin: '0 auto' }}>Share your code. Your friend receives ₹{referralReward} off, and you receive ₹{referralReward} credit after their successful order.</p>
        </div>

        <div className="glass-card" style={{ padding: '1.6rem', marginBottom: '1.25rem' }}>
          <div className="form-grid-3" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '1rem', textAlign: 'center' }}>
            {[
              ['1', 'Make a purchase', 'Your referral code is created automatically.'],
              ['2', 'Share your code', 'Your friend uses it while ordering.'],
              ['3', 'Get rewarded', 'Credit arrives after their order is delivered.'],
            ].map(([n, title, text]) => <div key={n}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', margin: '0 auto 0.6rem', display: 'grid', placeItems: 'center', background: 'rgba(200,169,81,.13)', color: '#C8A951', fontWeight: 700 }}>{n}</div>
              <div style={{ color: '#F1EFE7', fontWeight: 600, fontSize: '.9rem', marginBottom: '.3rem' }}>{title}</div>
              <div style={{ color: '#6B7280', fontSize: '.78rem', lineHeight: 1.5 }}>{text}</div>
            </div>)}
          </div>
        </div>

        <div className="glass-card" style={{ padding: '1.6rem' }}>
          <h2 style={{ fontFamily: 'var(--font-family-display)', color: '#F1EFE7', fontSize: '1.2rem', marginBottom: '.4rem' }}>Find your referral code</h2>
          <form onSubmit={lookup} style={{ display: 'flex', gap: '.65rem', flexWrap: 'wrap' }}>
            <input className="form-input" required value={contact} onChange={e => setContact(e.target.value)} placeholder="Mobile number or email" style={{ flex: '1 1 240px' }} />
            <button className="btn-primary" disabled={loading} type="submit" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              {loading && <i className="fa-solid fa-spinner fa-spin" />}
              {loading ? 'Checking…' : 'Find code'}
            </button>
          </form>
          {referral && <div style={{ marginTop: '1.3rem', padding: '1.25rem', borderRadius: '.7rem', background: 'rgba(200,169,81,.08)', border: '1px solid rgba(200,169,81,.22)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '.5rem' }}>
              <div>
                <div style={{ color: '#9CA3AF', fontSize: '.75rem', textTransform: 'uppercase', letterSpacing: '.06em' }}>YOUR REFERRAL CODE</div>
                <div style={{ color: '#C8A951', fontSize: '1.65rem', letterSpacing: '.08em', fontWeight: 800, fontFamily: 'monospace' }}>{referral.code}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ color: '#9CA3AF', fontSize: '.75rem', textTransform: 'uppercase' }}>Available Rewards</div>
                <div style={{ color: '#34D399', fontSize: '1.4rem', fontWeight: 800 }}>₹{referral.pendingAmount}</div>
              </div>
            </div>
            
            <div style={{ color: '#D1D5DB', fontSize: '.85rem', margin: '.7rem 0', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.7rem' }}>
              Total Earned: <strong>₹{referral.totalEarned}</strong> · Redeemed by <strong>{referral.redeemedCount}</strong> friends
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.85rem' }}>
              <button className="btn-outline" type="button" onClick={copyLink} style={{ fontSize: '0.8125rem' }}>
                <i className={copied ? "fa-solid fa-check" : "fa-regular fa-copy"} style={{ marginRight: '0.35rem' }} />
                {copied ? 'Link copied!' : 'Copy referral link'}
              </button>
              <Link to={`/payout?code=${encodeURIComponent(referral.code)}`} className="btn-primary" style={{ fontSize: '0.8125rem', padding: '0.5rem 1rem', textDecoration: 'none' }}>
                <i className="fa-solid fa-mobile-screen" style={{ marginRight: '0.35rem' }} />
                Claim UPI Payout ({`₹${referral.pendingAmount}`})
              </Link>
            </div>
          </div>}
        </div>
        <div style={{ textAlign: 'center', marginTop: '1.5rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/create" className="btn-primary">Create a biodata</Link>
          <Link to="/payout" className="btn-ghost">Claim Payouts →</Link>
        </div>
      </div>
    </div>
  )
}

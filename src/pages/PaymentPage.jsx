import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import useBiodataForm from '../hooks/useBiodataForm'
import useTemplates from '../hooks/useTemplates'
import useToast from '../hooks/useToast'
import BiodataPreview from '../components/BiodataPreview'
import TemplateCanvas from '../components/TemplateCanvas'
import SEO from '../components/SEO'
import { isValidEmail, isValidMobile, normalizeMobile } from '../utils/validation'
import { API } from '../config/api'

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = resolve
    script.onerror = () => reject(new Error('Could not load secure checkout.'))
    document.body.appendChild(script)
  })
}

export default function PaymentPage() {
  const { formData } = useBiodataForm()
  const { getTemplate } = useTemplates()
  const template = getTemplate(formData.selectedTemplateId)
  const navigate = useNavigate()
  const { toast } = useToast()
  const [searchParams] = useSearchParams()
  const fileInputRef = useRef(null)

  const [settings, setSettings] = useState(null)
  const [method, setMethod] = useState('test') // default to test mode or manual
  const [form, setForm] = useState({
    name: formData.name || '',
    phone: formData.mobile || '',
    email: formData.email || '',
    screenshot: null,
  })
  const [busy, setBusy] = useState(false)

  // Unified Promo code (Coupon or Referral)
  const initialReferral = (() => {
    const fromUrl = searchParams.get('ref')
    if (fromUrl) return fromUrl.trim().toUpperCase()
    try {
      return localStorage.getItem('jodimaker_referral_code') || sessionStorage.getItem('jodimaker_referral_code') || ''
    } catch {
      return ''
    }
  })()

  const initialCoupon = searchParams.get('coupon') || (() => {
    try {
      return localStorage.getItem('jodimaker_coupon_code') || ''
    } catch {
      return ''
    }
  })()

  // Pre-populate input with referral code if present, otherwise coupon code
  const [promoInput, setPromoInput] = useState(initialReferral || initialCoupon || '')
  const [appliedPromo, setAppliedPromo] = useState(null) // { type: 'coupon' | 'referral', code: '...', discount: 50 }
  const [promoLoading, setPromoLoading] = useState(false)
  const [promoError, setPromoError] = useState('')
  const [promoSuccess, setPromoSuccess] = useState('')

  useEffect(() => {
    fetch(`${API}/payment/settings/public`)
      .then(r => r.json())
      .then(data => {
        setSettings(data)
        const isManual = Boolean(data.manualEnabled && ['manual', 'both'].includes(data.paymentMode))
        const isRazorpay = Boolean(data.razorpayEnabled && ['razorpay', 'both'].includes(data.paymentMode))

        if (isManual && !isRazorpay) {
          setMethod('manual')
        } else if (isRazorpay && !isManual) {
          setMethod('razorpay')
        } else if (data.paymentMode === 'manual') {
          setMethod('manual')
        } else {
          setMethod('razorpay')
        }
      })
      .catch(() => toast.error('Payment options are unavailable.'))
  }, [])

  // Auto-apply promo code from URL / storage when template is loaded
  useEffect(() => {
    if (!template || template.price <= 0) return
    if (initialReferral) {
      applyPromoCode(initialReferral)
    } else if (initialCoupon) {
      applyPromoCode(initialCoupon)
    }
  }, [template])

  async function applyPromoCode(codeToApply) {
    const code = (codeToApply || promoInput).trim().toUpperCase()
    if (!code || !template) return

    setPromoLoading(true)
    setPromoError('')
    setPromoSuccess('')

    try {
      // 1. Try Coupon first
      const couponRes = await fetch(`${API}/coupons/validate?code=${encodeURIComponent(code)}&amount=${template.price}`)
      if (couponRes.ok) {
        const couponData = await couponRes.json()
        setAppliedPromo({
          type: 'coupon',
          code: couponData.code,
          discount: couponData.discount,
        })
        const msg = `Coupon "${couponData.code}" applied! Saved ₹${couponData.discount}`
        setPromoSuccess(msg)
        toast.success(msg)
        return
      }

      // 2. Try Referral next
      const refRes = await fetch(`${API}/referral/validate?code=${encodeURIComponent(code)}`)
      if (refRes.ok) {
        const refData = await refRes.json()
        const discountVal = refData.discount || settings?.referralAmount || 50
        setAppliedPromo({
          type: 'referral',
          code: refData.code,
          discount: discountVal,
        })
        const msg = `Referral code "${refData.code}" applied! Saved ₹${discountVal}`
        setPromoSuccess(msg)
        toast.success(msg)
        return
      }

      // Neither valid
      let errMsg = 'Invalid coupon or referral code'
      if (couponRes.status !== 404) {
        const couponErr = await couponRes.json()
        if (couponErr.error) errMsg = couponErr.error
      }
      throw new Error(errMsg)
    } catch (err) {
      setPromoError(err.message)
      toast.error(err.message || 'Invalid code')
      setAppliedPromo(null)
    } finally {
      setPromoLoading(false)
    }
  }

  function removePromo() {
    setAppliedPromo(null)
    setPromoInput('')
    setPromoSuccess('')
    setPromoError('')
    clearStoredPromos()
    toast.info('Code removed.')
  }

  function clearStoredPromos() {
    try {
      localStorage.removeItem('jodimaker_referral_code')
      sessionStorage.removeItem('jodimaker_referral_code')
      localStorage.removeItem('jodimaker_coupon_code')
    } catch { /* ignore */ }
  }

  if (!template) {
    return (
      <div style={{ minHeight: '65vh', display: 'grid', placeItems: 'center' }}>
        <Link className="btn-primary" to="/templates">Choose a template</Link>
      </div>
    )
  }

  const promoDiscount = appliedPromo ? appliedPromo.discount : 0
  const finalPrice = Math.max(0, (template.price || 0) - promoDiscount)
  const free = !template.isPremium || template.price === 0 || finalPrice === 0
  const manual = settings?.manualEnabled && ['manual', 'both'].includes(settings.paymentMode)
  const razorpay = settings?.razorpayEnabled && ['razorpay', 'both'].includes(settings.paymentMode)
  const set = (key, value) => setForm(old => ({ ...old, [key]: value }))

  const phoneError = form.phone && !isValidMobile(form.phone) ? 'Please enter a valid mobile number' : null
  const emailError = form.email && !isValidEmail(form.email) ? 'Please enter a valid email address (e.g. yourname@email.com)' : null

  function validateForm() {
    if (!form.name || !form.name.trim()) {
      toast.error('Please enter your full name.')
      return false
    }
    if (!form.phone || !form.phone.trim()) {
      toast.error('Please enter your mobile number.')
      return false
    }
    if (!isValidMobile(form.phone)) {
      toast.error('Please enter a valid mobile number.')
      return false
    }
    if (!form.email || !form.email.trim()) {
      toast.error('Please enter your email address to receive your biodata files.')
      return false
    }
    if (!isValidEmail(form.email)) {
      toast.error('Please enter a valid email address (e.g. name@example.com).')
      return false
    }
    return true
  }

  const payload = {
    templateId: template.id,
    customerName: form.name.trim(),
    customerPhone: normalizeMobile(form.phone),
    customerEmail: form.email.trim(),
    couponCode: appliedPromo?.type === 'coupon' ? appliedPromo.code : undefined,
    referralCode: appliedPromo?.type === 'referral' ? appliedPromo.code : undefined,
    formData: {
      ...formData,
      mobile: formData.mobile ? normalizeMobile(formData.mobile) : formData.mobile,
      whatsapp: formData.whatsapp ? normalizeMobile(formData.whatsapp) : formData.whatsapp,
    },
    customLayout: formData.customLayout,
  }

  async function submitManual(e) {
    if (e) e.preventDefault()
    if (!validateForm()) return

    if (!free && !form.screenshot) {
      toast.error('Please upload your payment screenshot before submitting.')
      return
    }

    setBusy(true)
    try {
      const body = new FormData()
      Object.entries(payload).forEach(([key, value]) =>
        body.append(key, key === 'formData' ? JSON.stringify(value) : (key === 'customLayout' ? JSON.stringify(value || {}) : value || ''))
      )
      if (form.screenshot) body.append('screenshot', form.screenshot)
      const response = await fetch(`${API}/payment/manual/submit`, { method: 'POST', body })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not submit order')
      clearStoredPromos()
      toast.success('Order placed successfully!')
      navigate('/success', {
        state: {
          orderId: data.orderId,
          orderKey: data.accessKey,
          paymentMode: 'manual',
          customerPhone: form.phone.trim(),
          customerEmail: form.email.trim(),
          referralCode: data.referralCode,
        },
      })
    } catch (err) {
      toast.error(err.message || 'Could not submit order')
    } finally {
      setBusy(false)
    }
  }


  async function payWithRazorpay() {
    if (!validateForm()) return

    setBusy(true)
    try {
      const response = await fetch(`${API}/payment/razorpay/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const order = await response.json()
      if (!response.ok) throw new Error(order.error || 'Could not create payment order')
      await loadRazorpay()
      new window.Razorpay({
        key: order.key,
        amount: order.amount * 100,
        currency: 'INR',
        name: settings?.siteTitle || 'JodiMaker',
        description: template.name,
        order_id: order.razorpayOrderId,
        prefill: { name: form.name.trim(), contact: form.phone.trim(), email: form.email.trim() },
        theme: { color: '#9B1B30' },
        handler: async result => {
          const check = await fetch(`${API}/payment/razorpay/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...result, orderId: order.orderId }),
          })
          const verified = await check.json()
          if (!check.ok) {
            toast.error(verified.error || 'Payment verification failed')
            return
          }
          clearStoredPromos()
          toast.success('Payment verified successfully!')
          navigate('/success', {
            state: {
              orderId: order.orderId,
              orderKey: order.accessKey,
              paymentMode: 'razorpay',
              customerPhone: form.phone.trim(),
              customerEmail: form.email.trim(),
              referralCode: verified.referralCode,
            },
          })
        },
      }).open()
    } catch (err) {
      toast.error(err.message || 'Could not initiate payment')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ minHeight: '80vh', padding: '3rem 1.5rem 5rem' }}>
      <SEO
        title="Complete Your Order"
        description="Secure checkout for marriage biodata download."
        noIndex={true}
      />
      <div className="container-md">
        <Link to="/preview" style={{ color: '#9CA3AF', fontSize: '.875rem' }}>
          ← Back to preview
        </Link>
        <h1 className="section-title" style={{ margin: '.6rem 0 1.5rem' }}>
          {free ? 'Get your free biodata' : 'Complete your order'}
        </h1>

        <div className="payment-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.25fr)', gap: '1.5rem', alignItems: 'start', width: '100%' }}>
          {/* Left summary */}
          <aside className="glass-card" style={{ padding: '1.4rem', minWidth: 0, width: '100%' }}>
            <div style={{ width: '100%', borderRadius: '.55rem', overflow: 'hidden', marginBottom: '.8rem', boxShadow: '0 4px 18px rgba(0,0,0,0.4)' }}>
              <BiodataPreview
                template={template}
                formData={formData}
                customLayout={formData.customLayout}
                isWatermarked={true}
                enableSecurity={true}
              />
            </div>
            <div style={{ color: '#F1EFE7', fontWeight: 700, fontSize: '1.1rem' }}>{template.name}</div>
            
            {/* Price Breakdown */}
            <div style={{ marginTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9CA3AF', fontSize: '0.875rem' }}>
                <span>Base Price</span>
                <span>{!template.isPremium || template.price === 0 ? 'FREE' : `₹${template.price}`}</span>
              </div>

              {appliedPromo?.type === 'coupon' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#34D399', fontSize: '0.875rem', fontWeight: 600 }}>
                  <span>Coupon ({appliedPromo.code})</span>
                  <span>−₹{appliedPromo.discount}</span>
                </div>
              )}

              {appliedPromo?.type === 'referral' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#C8A951', fontSize: '0.875rem', fontWeight: 600 }}>
                  <span>Referral ({appliedPromo.code})</span>
                  <span>−₹{appliedPromo.discount}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '.4rem', color: '#F1EFE7', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.6rem' }}>
                <span style={{ fontWeight: 600 }}>Total Payable</span>
                <strong style={{ fontSize: '1.25rem', color: free ? '#34D399' : '#C8A951' }}>
                  {free ? 'FREE' : `₹${finalPrice}`}
                </strong>
              </div>
            </div>

            {/* Coupon / Referral Code Input */}
            {template.isPremium && template.price > 0 && (
              <div style={{ marginTop: '1.25rem', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1rem' }}>
                <label className="form-label" style={{ fontSize: '0.8125rem', color: '#D1D5DB', marginBottom: '0.4rem', display: 'block' }}>
                  Have a coupon code or referral code?
                </label>
                {appliedPromo ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.5rem 0.75rem',
                    background: appliedPromo.type === 'coupon' ? 'rgba(52,211,153,0.1)' : 'rgba(200,169,81,0.1)',
                    border: appliedPromo.type === 'coupon' ? '1px solid rgba(52,211,153,0.3)' : '1px solid rgba(200,169,81,0.3)',
                    borderRadius: '0.375rem',
                  }}>
                    <div>
                      <span style={{
                        color: appliedPromo.type === 'coupon' ? '#34D399' : '#C8A951',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        fontFamily: 'monospace',
                      }}>
                        {appliedPromo.code}
                      </span>
                      <span style={{ color: '#9CA3AF', fontSize: '0.75rem', marginLeft: '0.4rem' }}>
                        ({appliedPromo.type === 'coupon' ? 'Coupon' : 'Referral'} −₹{appliedPromo.discount})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={removePromo}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#F87171',
                        cursor: 'pointer',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <input
                      className="form-input"
                      style={{ padding: '0.45rem 0.65rem', fontSize: '0.8125rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                      placeholder="ENTER COUPON OR REFERRAL CODE"
                      value={promoInput}
                      onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoError(''); setPromoSuccess('') }}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); applyPromoCode() } }}
                    />
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => applyPromoCode()}
                      disabled={promoLoading || !promoInput.trim()}
                      style={{ padding: '0.45rem 0.85rem', fontSize: '0.8125rem', whiteSpace: 'nowrap', borderColor: 'rgba(200,169,81,0.4)', color: '#C8A951' }}
                    >
                      {promoLoading ? <i className="fa-solid fa-spinner fa-spin" /> : 'Apply'}
                    </button>
                  </div>
                )}
                {promoError && (
                  <div style={{ color: '#F87171', fontSize: '0.75rem', marginTop: '0.35rem' }}>
                    <i className="fa-solid fa-circle-exclamation" style={{ marginRight: '0.3rem' }} />
                    {promoError}
                  </div>
                )}
                {promoSuccess && (
                  <div style={{ color: '#34D399', fontSize: '0.75rem', marginTop: '0.35rem' }}>
                    <i className="fa-solid fa-circle-check" style={{ marginRight: '0.3rem' }} />
                    {promoSuccess}
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Right checkout form */}
          <form
            className="glass-card"
            onSubmit={e => {
              e.preventDefault()
              if (method === 'razorpay' && !free) {
                payWithRazorpay()
              } else {
                submitManual(e)
              }
            }}
            style={{ padding: '1.5rem', minWidth: 0, width: '100%', overflow: 'hidden' }}
          >
            <div style={{ display: 'grid', gap: '.85rem' }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.8125rem', color: '#D1D5DB', marginBottom: '0.35rem', display: 'block' }}>
                  Full Name <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <input
                  className="form-input"
                  required
                  value={form.name}
                  onChange={e => set('name', e.target.value)}
                  placeholder="e.g. Priya Sharma"
                />
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8125rem', color: '#D1D5DB', marginBottom: '0.35rem', display: 'block' }}>
                  Mobile Number <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <input
                  className="form-input"
                  required
                  type="tel"
                  value={form.phone}
                  onChange={e => {
                    const clean = e.target.value.replace(/[^0-9+\s\-()]/g, '')
                    set('phone', clean)
                  }}
                  style={{
                    borderColor: phoneError ? '#EF4444' : undefined,
                  }}
                  placeholder="+91 98765 43210"
                />
                {phoneError && (
                  <p style={{ color: '#F87171', fontSize: '0.78rem', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <i className="fa-solid fa-circle-exclamation" />
                    {phoneError}
                  </p>
                )}
              </div>

              <div>
                <label className="form-label" style={{ fontSize: '0.8125rem', color: '#D1D5DB', marginBottom: '0.35rem', display: 'block' }}>
                  Email Address <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <input
                  className="form-input"
                  required
                  type="email"
                  value={form.email}
                  onChange={e => set('email', e.target.value)}
                  style={{
                    borderColor: emailError ? '#EF4444' : undefined,
                  }}
                  placeholder="your@email.com"
                />
                {emailError && (
                  <p style={{ color: '#F87171', fontSize: '0.78rem', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <i className="fa-solid fa-circle-exclamation" />
                    {emailError}
                  </p>
                )}
                <p style={{ color: '#9CA3AF', fontSize: '0.75rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <i className="fa-solid fa-circle-info" style={{ color: '#C8A951', fontSize: '0.75rem' }} />
                  Your high-resolution PDF & JPG files will be delivered to this email & mobile.
                </p>
              </div>

              {!free && (
                <>
                  {razorpay && manual && (
                    <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      <button
                        type="button"
                        className={method === 'razorpay' ? 'btn-primary' : 'btn-outline'}
                        style={{ flex: 1, minWidth: '130px', fontSize: '0.85rem' }}
                        onClick={() => setMethod('razorpay')}
                      >
                        <i className="fa-solid fa-credit-card" /> Razorpay (Instant)
                      </button>
                      <button
                        type="button"
                        className={method === 'manual' ? 'btn-primary' : 'btn-outline'}
                        style={{ flex: 1, minWidth: '130px', fontSize: '0.85rem' }}
                        onClick={() => setMethod('manual')}
                      >
                        <i className="fa-solid fa-qrcode" /> Manual UPI QR
                      </button>
                    </div>
                  )}

                  {/* Manual UPI Box */}
                  {method === 'manual' && (
                    <div style={{
                      padding: '1.25rem',
                      background: 'rgba(255,255,255,.03)',
                      border: '1px solid rgba(200,169,81,0.2)',
                      borderRadius: '.75rem',
                      textAlign: 'center',
                      width: '100%',
                      minWidth: 0,
                      boxSizing: 'border-box',
                    }}>
                      {Boolean(settings?.manualUpiQrUrl) && (
                        <div style={{ marginBottom: '0.85rem' }}>
                          <img
                            src={settings.manualUpiQrUrl.replace(/^https?:\/\/[^/]+/, '')}
                            alt="UPI QR Code"
                            style={{
                              width: 160,
                              height: 160,
                              objectFit: 'contain',
                              display: 'block',
                              margin: '0 auto',
                              borderRadius: '8px',
                              border: '1px solid rgba(200,169,81,0.3)',
                              background: '#fff',
                              padding: '6px',
                            }}
                          />
                        </div>
                      )}

                      <div style={{ marginBottom: '0.9rem' }}>
                        <div style={{ fontSize: '0.75rem', color: '#9CA3AF', marginBottom: '0.2rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          Pay to UPI ID / VPA
                        </div>
                        <div style={{
                          color: '#C8A951',
                          fontWeight: 700,
                          fontSize: '1rem',
                          fontFamily: 'monospace',
                          background: 'rgba(200,169,81,0.1)',
                          padding: '0.35rem 0.75rem',
                          borderRadius: '6px',
                          display: 'inline-block',
                          maxWidth: '100%',
                          wordBreak: 'break-all',
                        }}>
                          {settings?.manualUpiId || 'UPI details are not configured'}
                        </div>
                        {settings?.manualPayeeName && (
                          <div style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: '0.25rem' }}>
                            Name: <span style={{ color: '#F1EFE7' }}>{settings.manualPayeeName}</span>
                          </div>
                        )}
                      </div>

                      {/* Native & Reliable File Upload Component */}
                      <input
                        id="screenshot-input"
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={e => {
                          const file = e.target.files?.[0] || null
                          set('screenshot', file)
                        }}
                        style={{
                          position: 'absolute',
                          width: '1px',
                          height: '1px',
                          padding: 0,
                          margin: '-1px',
                          overflow: 'hidden',
                          clip: 'rect(0, 0, 0, 0)',
                          whiteSpace: 'nowrap',
                          border: 0,
                        }}
                      />

                      {form.screenshot ? (
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          padding: '0.75rem',
                          background: 'rgba(52,211,153,0.08)',
                          border: '1px solid rgba(52,211,153,0.35)',
                          borderRadius: '0.5rem',
                          textAlign: 'left',
                          width: '100%',
                          minWidth: 0,
                          boxSizing: 'border-box',
                        }}>
                          <div style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            flexShrink: 0,
                            background: '#130F2A',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid rgba(52,211,153,0.3)',
                          }}>
                            <img
                              src={URL.createObjectURL(form.screenshot)}
                              alt="Screenshot Preview"
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                          <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                            <div
                              title={form.screenshot.name}
                              style={{
                                color: '#34D399',
                                fontSize: '0.85rem',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: '100%',
                              }}
                            >
                              <i className="fa-solid fa-circle-check" style={{ marginRight: '0.35rem' }} />
                              {form.screenshot.name.length > 26
                                ? form.screenshot.name.slice(0, 16) + '…' + form.screenshot.name.slice(-8)
                                : form.screenshot.name}
                            </div>
                            <div style={{ color: '#9CA3AF', fontSize: '0.75rem', marginTop: '1px' }}>
                              {(form.screenshot.size / (1024 * 1024)).toFixed(2)} MB · Ready to submit
                            </div>
                          </div>
                          <label
                            htmlFor="screenshot-input"
                            style={{
                              color: '#C8A951',
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                              padding: '0.35rem 0.6rem',
                              border: '1px solid rgba(200,169,81,0.3)',
                              borderRadius: '4px',
                              background: 'rgba(0,0,0,0.2)',
                              flexShrink: 0,
                            }}
                          >
                            Change
                          </label>
                        </div>
                      ) : (
                        <label
                          htmlFor="screenshot-input"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.5rem',
                            padding: '1.25rem 1rem',
                            border: '2px dashed rgba(200,169,81,0.35)',
                            borderRadius: '0.5rem',
                            background: 'rgba(200,169,81,0.03)',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            width: '100%',
                            boxSizing: 'border-box',
                          }}
                        >
                          <div style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            background: 'rgba(200,169,81,0.12)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}>
                            <i className="fa-solid fa-cloud-arrow-up" style={{ color: '#C8A951', fontSize: '1.2rem' }} />
                          </div>
                          <div style={{ color: '#F1EFE7', fontSize: '0.875rem', fontWeight: 600 }}>
                            Click to Upload Payment Screenshot
                          </div>
                          <div style={{ color: '#9CA3AF', fontSize: '0.75rem' }}>
                            PNG, JPG, JPEG, WEBP or HEIC (up to 15MB)
                          </div>
                        </label>
                      )}
                    </div>
                  )}
                </>
              )}

              {free ? (
                <button className="btn-primary" disabled={busy} style={{ width: '100%', fontSize: '1rem', padding: '0.85rem' }}>
                  {busy ? <><i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.5rem' }} /> Generating biodata…</> : 'Download Free Biodata'}
                </button>
              ) : method === 'razorpay' ? (
                <button type="button" className="btn-primary" disabled={busy || !razorpay} onClick={payWithRazorpay}>
                  {busy ? <><i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.5rem' }} /> Opening checkout…</> : `Pay ₹${finalPrice} securely`}
                </button>
              ) : (
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={busy || !form.screenshot}
                  style={{
                    opacity: (!form.screenshot && !busy) ? 0.7 : 1,
                  }}
                >
                  {busy ? <><i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.5rem' }} /> Submitting proof…</> : form.screenshot ? 'Submit Payment Proof' : 'Upload Screenshot to Continue'}
                </button>
              )}

              <p style={{ color: '#6B7280', fontSize: '0.75rem', textAlign: 'center', margin: '0.25rem 0 0' }}>
                By ordering, you agree to our{' '}
                <Link to="/terms" target="_blank" style={{ color: '#9CA3AF', textDecoration: 'underline' }}>Terms</Link>
                {' '}&amp;{' '}
                <Link to="/refund-policy" target="_blank" style={{ color: '#9CA3AF', textDecoration: 'underline' }}>Refund Policy</Link>.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}


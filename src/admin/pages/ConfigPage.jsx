import { useEffect, useRef, useState } from 'react'
import { useAdminAuth } from '../context/AdminAuthContext'
import AdminLayout from '../components/AdminLayout'
import useToast from '../../hooks/useToast'

export default function ConfigPage() {
  const { apiCall, apiUpload } = useAdminAuth()
  const { toast } = useToast()
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [qrFile, setQrFile] = useState(null)
  const qrFileRef = useRef(null)

  useEffect(() => {
    apiCall('/settings')
      .then(d => setSettings(d.settings))
      .catch(err => toast.error(err.message || 'Failed to load configuration'))
      .finally(() => setLoading(false))
  }, [])

  async function save(e) {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      const fields = [
        'paymentMode', 'manualUpiId', 'manualPayeeName',
        'referralEnabled', 'referralAmount',
        'dataRetentionDays',
        'siteTitle', 'supportEmail', 'supportPhone', 'supportWhatsApp',
        'autoSendRazorpayEmail',
        'tawkEnabled',
      ]
      for (const f of fields) {
        if (settings[f] !== undefined) fd.append(f, settings[f])
      }
      if (qrFile) fd.append('manualUpiQr', qrFile)

      const d = await apiUpload('/settings', fd, 'PATCH')
      setSettings(d.settings)
      setQrFile(null)
      toast.success('Configuration settings saved successfully!')
    } catch (e) {
      toast.error(e.message || 'Failed to save configuration settings')
    }
    finally { setSaving(false) }
  }

  function set(key, val) { setSettings(s => ({ ...s, [key]: val })) }

  if (loading || !settings) return (
    <AdminLayout>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#C8A951' }} />
      </div>
    </AdminLayout>
  )

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem', maxWidth: '760px' }}>
        <h1 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.375rem', color: '#F1EFE7', marginBottom: '0.25rem' }}>
          Configuration
        </h1>
        <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: '1.75rem' }}>Super Admin only. Changes take effect immediately.</p>

        <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* Payment Mode */}
          <ConfigSection title="Payment Mode" icon="fa-credit-card">
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {['razorpay', 'manual', 'both'].map(m => (
                <label key={m} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input type="radio" name="paymentMode" value={m} checked={settings.paymentMode === m} onChange={() => set('paymentMode', m)} />
                  <span style={{ color: '#F1EFE7', fontSize: '0.9375rem', textTransform: 'capitalize' }}>{m === 'both' ? 'Both (Razorpay + Manual)' : m === 'razorpay' ? 'Razorpay Only' : 'Manual UPI Only'}</span>
                </label>
              ))}
            </div>
          </ConfigSection>

          {/* Razorpay Auto-Delivery */}
          {(settings.paymentMode === 'razorpay' || settings.paymentMode === 'both') && (
            <ConfigSection title="Razorpay Auto-Delivery" icon="fa-bolt">
              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(settings.autoSendRazorpayEmail)}
                  onChange={(e) => set('autoSendRazorpayEmail', e.target.checked)}
                  style={{ width: '1rem', height: '1rem', accentColor: '#C8A951', marginTop: '0.2rem' }}
                />
                <div>
                  <span style={{ color: '#F1EFE7', fontSize: '0.875rem', fontWeight: 600 }}>
                    Auto-send biodata email for Razorpay payments
                  </span>
                  <p style={{ color: '#6B7280', fontSize: '0.78rem', margin: '0.15rem 0 0' }}>
                    When enabled, orders paid through Razorpay will automatically have their biodata emailed upon payment verification.
                  </p>
                </div>
              </label>
            </ConfigSection>
          )}

          {/* Manual UPI */}
          {(settings.paymentMode === 'manual' || settings.paymentMode === 'both') && (
            <ConfigSection title="Manual UPI / QR" icon="fa-qrcode">
              <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">UPI ID</label>
                  <input className="form-input" value={settings.manualUpiId || ''} onChange={e => set('manualUpiId', e.target.value)} placeholder="name@upi" />
                </div>
                <div>
                  <label className="form-label">Payee Name</label>
                  <input className="form-input" value={settings.manualPayeeName || ''} onChange={e => set('manualPayeeName', e.target.value)} placeholder="JodiMaker" />
                </div>
              </div>
              <div style={{ marginTop: '1rem' }}>
                <label className="form-label">UPI QR Code Image</label>
                
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.25rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                  {(qrFile || settings.manualUpiQrUrl) && (
                    <div style={{
                      position: 'relative',
                      background: '#fff',
                      padding: '6px',
                      borderRadius: '8px',
                      border: '1px solid rgba(200,169,81,0.35)',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
                    }}>
                      <img
                        src={qrFile ? URL.createObjectURL(qrFile) : settings.manualUpiQrUrl.replace(/^https?:\/\/[^/]+/, '')}
                        alt="UPI QR Preview"
                        style={{ width: '130px', height: '130px', objectFit: 'contain', display: 'block' }}
                      />
                      <div style={{
                        position: 'absolute',
                        bottom: '-8px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: '#0B0817',
                        color: '#C8A951',
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        border: '1px solid rgba(200,169,81,0.4)',
                        whiteSpace: 'nowrap',
                      }}>
                        {qrFile ? 'NEW PREVIEW' : 'CURRENT QR'}
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, minWidth: '220px' }}>
                    <input
                      ref={qrFileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={e => setQrFile(e.target.files?.[0] || null)}
                      hidden
                    />
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-outline admin-file-button"
                        onClick={() => qrFileRef.current?.click()}
                        style={{ fontSize: '0.85rem', padding: '0.55rem 0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
                      >
                        <i className="fa-solid fa-qrcode" style={{ color: '#C8A951' }} />
                        <span>{qrFile ? qrFile.name : (settings.manualUpiQrUrl ? 'Change QR Image' : 'Choose QR Code Image')}</span>
                      </button>
                      {qrFile && (
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() => {
                            setQrFile(null)
                            if (qrFileRef.current) qrFileRef.current.value = ''
                          }}
                          style={{ fontSize: '0.8rem', padding: '0.55rem 0.75rem', color: '#EF4444', borderColor: 'rgba(239,68,68,0.3)' }}
                          title="Cancel selection"
                        >
                          <i className="fa-solid fa-xmark" />
                        </button>
                      )}
                    </div>
                    <p style={{ color: '#9CA3AF', fontSize: '0.75rem', margin: 0, lineHeight: 1.4 }}>
                      Upload your static PhonePe / Google Pay / Paytm merchant or personal UPI QR image (PNG, JPG, WEBP).
                    </p>
                  </div>
                </div>
              </div>
            </ConfigSection>
          )}

          {/* Referral */}
          <ConfigSection title="Referral Program" icon="fa-share-nodes">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.875rem' }}>
              <ToggleSwitch checked={settings.referralEnabled} onChange={v => set('referralEnabled', v)} />
              <span style={{ color: '#F1EFE7', fontSize: '0.9375rem' }}>Enable referral program</span>
            </div>
            {settings.referralEnabled && (
              <div style={{ maxWidth: '200px' }}>
                <label className="form-label">Referral Amount (₹)</label>
                <input className="form-input" type="number" min={0} value={settings.referralAmount} onChange={e => set('referralAmount', Number(e.target.value))} />
              </div>
            )}
          </ConfigSection>

          {/* Data Retention */}
          <ConfigSection title="Data Retention" icon="fa-shield-halved">
            <p style={{ color: '#9CA3AF', fontSize: '0.8125rem', marginBottom: '0.75rem', lineHeight: 1.6 }}>
              After this many days, personal biodata data and generated files will be automatically deleted from delivered orders. Payment records are never deleted.
            </p>
            <div style={{ maxWidth: '200px' }}>
              <label className="form-label">Retention Period (days)</label>
              <input className="form-input" type="number" min={7} max={365} value={settings.dataRetentionDays} onChange={e => set('dataRetentionDays', Number(e.target.value))} />
            </div>
          </ConfigSection>

          {/* Site Settings */}
          <ConfigSection title="Site Settings" icon="fa-globe">
            <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label className="form-label">Site Title</label>
                <input className="form-input" value={settings.siteTitle || ''} onChange={e => set('siteTitle', e.target.value)} />
              </div>
              <div>
                <label className="form-label">Support Email</label>
                <input className="form-input" type="email" value={settings.supportEmail || ''} onChange={e => set('supportEmail', e.target.value)} />
              </div>
              <div>
                <label className="form-label">Support Phone</label>
                <input className="form-input" value={settings.supportPhone || ''} onChange={e => set('supportPhone', e.target.value)} />
              </div>
              <div>
                <label className="form-label">WhatsApp Number</label>
                <input className="form-input" value={settings.supportWhatsApp || ''} onChange={e => set('supportWhatsApp', e.target.value)} />
              </div>
            </div>
          </ConfigSection>

          {/* Tawk.to Live Chat */}
          <ConfigSection title="Tawk.to Live Chat Support" icon="fa-comments">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.625rem' }}>
              <ToggleSwitch checked={settings.tawkEnabled !== false} onChange={v => set('tawkEnabled', v)} />
              <span style={{ color: '#F1EFE7', fontSize: '0.9375rem' }}>Enable Tawk.to live chat widget on customer pages</span>
            </div>

            <p style={{ color: '#9CA3AF', fontSize: '0.8125rem', margin: 0, lineHeight: 1.5 }}>
              Property ID and Widget ID are securely loaded from server environment variables (<code>TAWK_PROPERTY_ID</code> and <code>TAWK_WIDGET_ID</code> in <code>.env</code>).
            </p>
          </ConfigSection>

          <button type="submit" className="btn-primary" disabled={saving} style={{ alignSelf: 'flex-start', padding: '0.75rem 2rem' }}>
            {saving ? <i className="fa-solid fa-spinner fa-spin" /> : <i className="fa-solid fa-floppy-disk" />}
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </div>
    </AdminLayout>
  )
}

function ConfigSection({ title, icon, children }) {
  return (
    <div className="glass-card" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '0.75rem' }}>
        <i className={`fa-solid ${icon}`} style={{ color: '#C8A951', fontSize: '0.9375rem' }} />
        <span style={{ fontFamily: 'var(--font-family-display)', fontWeight: 600, fontSize: '0.9375rem', color: '#F1EFE7' }}>{title}</span>
      </div>
      {children}
    </div>
  )
}

function ToggleSwitch({ checked, onChange }) {
  return (
    <div
      onClick={() => onChange(!checked)}
      style={{
        width: '44px', height: '24px', borderRadius: '12px', cursor: 'pointer', position: 'relative',
        background: checked ? '#9B1B30' : 'rgba(255,255,255,0.1)',
        transition: 'background 0.2s', flexShrink: 0,
      }}
    >
      <div style={{
        position: 'absolute', top: '3px', left: checked ? '23px' : '3px',
        width: '18px', height: '18px', borderRadius: '50%', background: '#fff',
        transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
      }} />
    </div>
  )
}

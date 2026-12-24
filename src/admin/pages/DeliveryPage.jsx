import { useEffect, useState } from 'react'
import { useAdminAuth } from '../context/AdminAuthContext'
import AdminLayout from '../components/AdminLayout'
import useToast from '../../hooks/useToast'

export default function DeliveryPage() {
  const { apiCall } = useAdminAuth()
  const { toast } = useToast()

  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [testEmail, setTestEmail] = useState('')
  const [testingSmtp, setTestingSmtp] = useState(false)
  const [activeTab, setActiveTab] = useState('smtp') // 'smtp' | 'template' | 'preview'

  const defaultBodyTemplate = `
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; color: #1f2937;">
  <h2 style="color: #9B1B30; margin-top: 0; font-size: 22px;">Your Marriage Biodata is Ready! 🎉</h2>
  <p style="font-size: 15px; line-height: 1.5;">Dear <strong>{{customerName}}</strong>,</p>
  <p style="font-size: 14px; line-height: 1.5; color: #4b5563;">Thank you for choosing {{siteTitle}}. Your personalized marriage biodata has been created and generated successfully.</p>
  
  <div style="background: #fdf2f4; border-left: 4px solid #9B1B30; padding: 12px 16px; margin: 18px 0; border-radius: 4px;">
    <p style="margin: 4px 0; font-size: 14px;"><strong>Order ID:</strong> {{orderId}}</p>
    <p style="margin: 4px 0; font-size: 14px;"><strong>Template:</strong> {{templateName}}</p>
  </div>

  <p style="font-size: 14px; line-height: 1.5; color: #4b5563;">Your print-ready files are attached to this email as high-resolution <strong>PDF</strong> and <strong>JPG</strong> formats.</p>

  <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 13px; color: #6b7280;">
    <p style="margin: 4px 0;">Need any changes within 30 days? Reply directly to this email or reach us at <a href="mailto:{{supportEmail}}" style="color: #9B1B30; text-decoration: none;">{{supportEmail}}</a>.</p>
    <p style="margin: 12px 0 0; font-weight: bold; color: #9B1B30;">— Team {{siteTitle}}</p>
  </div>
</div>`

  useEffect(() => {
    apiCall('/settings')
      .then((d) => {
        const s = d.settings || {}
        if (!s.emailBody) s.emailBody = defaultBodyTemplate.trim()
        if (!s.emailSubject) s.emailSubject = 'Your JodiMaker Biodata is Ready — Order {{orderId}}'
        setSettings(s)
      })
      .catch((err) => {
        toast.error(err.message || 'Failed to load delivery settings')
      })
      .finally(() => setLoading(false))
  }, [])

  function set(key, val) {
    setSettings((s) => ({ ...s, [key]: val }))
  }

  async function saveConfig(e) {
    if (e) e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        smtpHost: settings.smtpHost || '',
        smtpPort: Number(settings.smtpPort) || 465,
        smtpSecure: settings.smtpSecure,
        smtpUser: settings.smtpUser || '',
        smtpPass: settings.smtpPass || '',
        smtpFromName: settings.smtpFromName || '',
        smtpFromEmail: settings.smtpFromEmail || '',
        emailSubject: settings.emailSubject || '',
        emailBody: settings.emailBody || '',
        autoSendRazorpayEmail: settings.autoSendRazorpayEmail,
      }

      const d = await apiCall('/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
      setSettings(d.settings)
      toast.success('Biodata delivery settings saved successfully!')
    } catch (err) {
      toast.error(err.message || 'Failed to save delivery settings')
    } finally {
      setSaving(false)
    }
  }

  async function handleTestSmtp() {
    if (!settings.smtpHost || !settings.smtpUser) {
      toast.error('Please enter at least SMTP Host and Username before testing.')
      return
    }
    setTestingSmtp(true)
    try {
      const d = await apiCall('/settings/delivery/test', {
        method: 'POST',
        body: JSON.stringify({
          smtpHost: settings.smtpHost,
          smtpPort: settings.smtpPort,
          smtpSecure: settings.smtpSecure,
          smtpUser: settings.smtpUser,
          smtpPass: settings.smtpPass,
          smtpFromName: settings.smtpFromName,
          smtpFromEmail: settings.smtpFromEmail,
          testEmail: testEmail.trim() || undefined,
        }),
      })
      toast.success(d.message || 'SMTP Connection verified successfully!')
    } catch (err) {
      toast.error(err.message || 'SMTP test connection failed')
    } finally {
      setTestingSmtp(false)
    }
  }

  const insertVariable = (tag) => {
    set('emailBody', (settings.emailBody || '') + tag)
  }

  const renderPreviewHtml = () => {
    let body = settings?.emailBody || defaultBodyTemplate
    const sample = {
      customerName: 'Rahul Sharma',
      orderId: 'JM-K829XQ',
      templateName: 'Royal Maroon',
      siteTitle: settings?.siteTitle || 'JodiMaker',
      supportEmail: settings?.supportEmail || settings?.smtpFromEmail || 'support@jodimaker.com',
    }
    Object.entries(sample).forEach(([k, v]) => {
      body = body.replaceAll(`{{${k}}}`, v)
    })
    return body
  }

  if (loading || !settings) {
    return (
      <AdminLayout>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#C8A951' }} />
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem', maxWidth: '980px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.375rem', color: '#F1EFE7', marginBottom: '0.25rem' }}>
              <i className="fa-solid fa-paper-plane" style={{ color: '#C8A951', marginRight: '0.625rem' }} />
              Biodata Delivery & SMTP Configuration
            </h1>
            <p style={{ color: '#9CA3AF', fontSize: '0.875rem' }}>
              Configure SMTP credentials, outgoing mail server, and customize email templates sent to customers.
            </p>
          </div>

          <button
            onClick={saveConfig}
            disabled={saving}
            className="btn-primary"
            style={{ fontSize: '0.875rem', padding: '0.6rem 1.25rem' }}
          >
            {saving ? (
              <>
                <i className="fa-solid fa-spinner fa-spin" /> Saving Settings…
              </>
            ) : (
              <>
                <i className="fa-solid fa-floppy-disk" /> Save Configuration
              </>
            )}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '1.5rem' }}>
          {[
            { id: 'smtp', label: 'SMTP Server Settings', icon: 'fa-server' },
            { id: 'template', label: 'Email Template & Message', icon: 'fa-envelope-open-text' },
            { id: 'preview', label: 'Live Email Preview', icon: 'fa-eye' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.65rem 1rem',
                background: activeTab === tab.id ? 'rgba(200, 169, 81, 0.15)' : 'transparent',
                border: 'none',
                borderBottom: activeTab === tab.id ? '2px solid #C8A951' : '2px solid transparent',
                color: activeTab === tab.id ? '#C8A951' : '#9CA3AF',
                fontWeight: 600,
                fontSize: '0.875rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <i className={`fa-solid ${tab.icon}`} /> {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: SMTP Settings */}
        {activeTab === 'smtp' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1rem', color: '#F1EFE7', margin: 0, fontWeight: 600 }}>
                  Mail Server Credentials
                </h3>
                <p style={{ color: '#6B7280', fontSize: '0.8rem', margin: '0.25rem 0 0' }}>
                  Supports Gmail, Hostinger, Zoho, Amazon SES, SendGrid, or custom SMTP servers.
                </p>
              </div>

              <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label className="form-label">SMTP Host</label>
                  <input
                    className="form-input"
                    value={settings.smtpHost || ''}
                    onChange={(e) => set('smtpHost', e.target.value)}
                    placeholder="e.g. smtp.gmail.com or mail.yourdomain.com"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="form-label">SMTP Port</label>
                    <input
                      className="form-input"
                      type="number"
                      value={settings.smtpPort || 465}
                      onChange={(e) => set('smtpPort', e.target.value)}
                      placeholder="465 or 587"
                    />
                  </div>
                  <div>
                    <label className="form-label">Encryption</label>
                    <select
                      className="form-input"
                      value={settings.smtpSecure ? 'ssl' : 'tls'}
                      onChange={(e) => set('smtpSecure', e.target.value === 'ssl')}
                      style={{ cursor: 'pointer', appearance: 'auto', background: 'rgba(255,255,255,0.05)' }}
                    >
                      <option value="ssl" style={{ background: '#130e26', color: '#F1EFE7' }}>SSL / TLS (Port 465)</option>
                      <option value="tls" style={{ background: '#130e26', color: '#F1EFE7' }}>STARTTLS (Port 587)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="form-label">SMTP Username / Email</label>
                  <input
                    className="form-input"
                    value={settings.smtpUser || ''}
                    onChange={(e) => set('smtpUser', e.target.value)}
                    placeholder="e.g. orders@jodimaker.com"
                  />
                </div>

                <div>
                  <label className="form-label">SMTP Password / App Password</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      className="form-input"
                      type={showPassword ? 'text' : 'password'}
                      value={settings.smtpPass || ''}
                      onChange={(e) => set('smtpPass', e.target.value)}
                      placeholder={settings.smtpPassSet ? 'Saved. Leave blank to keep it' : 'Enter SMTP password or app password'}
                      style={{ paddingRight: '2.5rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '0.75rem',
                        background: 'transparent',
                        border: 0,
                        color: '#9CA3AF',
                        cursor: 'pointer',
                      }}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`} />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="form-label">Sender Display Name</label>
                  <input
                    className="form-input"
                    value={settings.smtpFromName || ''}
                    onChange={(e) => set('smtpFromName', e.target.value)}
                    placeholder="e.g. JodiMaker"
                  />
                </div>

                <div>
                  <label className="form-label">Sender "From" Email</label>
                  <input
                    className="form-input"
                    value={settings.smtpFromEmail || ''}
                    onChange={(e) => set('smtpFromEmail', e.target.value)}
                    placeholder="e.g. orders@jodimaker.com (leave blank to use SMTP user)"
                  />
                </div>
              </div>

              {/* Razorpay Auto-Delivery Toggle */}
              <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.autoSendRazorpayEmail)}
                    onChange={(e) => set('autoSendRazorpayEmail', e.target.checked)}
                    style={{ width: '1rem', height: '1rem', accentColor: '#C8A951', marginTop: '0.15rem' }}
                  />
                  <div>
                    <span style={{ color: '#F1EFE7', fontSize: '0.875rem', fontWeight: 600 }}>
                      Auto-send biodata email for Razorpay payments
                    </span>
                    <p style={{ color: '#6B7280', fontSize: '0.78rem', margin: '0.15rem 0 0' }}>
                      When enabled, orders paid through Razorpay will automatically have their generated biodata emailed upon payment verification. Disabled by default.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {/* Test Connection Card */}
            <div className="glass-card" style={{ padding: '1.5rem', borderColor: 'rgba(200, 169, 81, 0.25)' }}>
              <h3 style={{ fontSize: '0.9375rem', color: '#C8A951', margin: '0 0 0.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <i className="fa-solid fa-vial" style={{ marginRight: '0.4rem' }} /> Test Mail Server Connection
              </h3>
              <p style={{ color: '#9CA3AF', fontSize: '0.8125rem', marginBottom: '1rem' }}>
                Verify your credentials and send a test message to ensure the mail server accepts outgoing biodata attachments.
              </p>

              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  className="form-input"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Enter recipient email (e.g. admin@gmail.com)"
                  style={{ flex: 1, minWidth: '240px' }}
                />
                <button
                  type="button"
                  onClick={handleTestSmtp}
                  disabled={testingSmtp}
                  className="btn-outline"
                  style={{ padding: '0.55rem 1.25rem', fontSize: '0.875rem' }}
                >
                  {testingSmtp ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin" /> Testing Connection…
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-paper-plane" /> Send Test Email
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Email Template Customization */}
        {activeTab === 'template' && (
          <div className="glass-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label className="form-label">Email Subject Line</label>
              <input
                className="form-input"
                value={settings.emailSubject || ''}
                onChange={(e) => set('emailSubject', e.target.value)}
                placeholder="Your JodiMaker Biodata is Ready — Order {{orderId}}"
              />
              <p style={{ color: '#6B7280', fontSize: '0.78rem', marginTop: '0.35rem' }}>
                Supports dynamic tags: <code>{'{{orderId}}'}</code>, <code>{'{{customerName}}'}</code>, <code>{'{{siteTitle}}'}</code>
              </p>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <label className="form-label" style={{ margin: 0 }}>
                  Email HTML / Message Body
                </label>
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.75rem', color: '#9CA3AF', alignSelf: 'center', marginRight: '0.2rem' }}>
                    Click to insert:
                  </span>
                  {[
                    '{{customerName}}',
                    '{{orderId}}',
                    '{{templateName}}',
                    '{{siteTitle}}',
                    '{{supportEmail}}',
                  ].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => insertVariable(tag)}
                      style={{
                        background: 'rgba(200, 169, 81, 0.12)',
                        border: '1px solid rgba(200, 169, 81, 0.25)',
                        color: '#C8A951',
                        fontSize: '0.72rem',
                        padding: '0.15rem 0.45rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontFamily: 'monospace',
                      }}
                      title={`Insert ${tag}`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                className="form-input"
                rows={12}
                value={settings.emailBody || ''}
                onChange={(e) => set('emailBody', e.target.value)}
                placeholder="Enter HTML or plain text template for the email body..."
                style={{ fontFamily: 'monospace', fontSize: '0.8125rem', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-start', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => set('emailBody', defaultBodyTemplate.trim())}
                style={{ fontSize: '0.8125rem' }}
              >
                <i className="fa-solid fa-rotate-left" /> Reset to Default Template
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: Live Preview */}
        {activeTab === 'preview' && (
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <span style={{ color: '#9CA3AF', fontSize: '0.8125rem', fontWeight: 600 }}>Subject:</span>
                <span style={{ color: '#F1EFE7', fontSize: '0.875rem', fontWeight: 700 }}>
                  {(settings.emailSubject || '')
                    .replace('{{orderId}}', 'JM-K829XQ')
                    .replace('{{customerName}}', 'Rahul Sharma')
                    .replace('{{siteTitle}}', settings.siteTitle || 'JodiMaker')}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ color: '#9CA3AF', fontSize: '0.8125rem', fontWeight: 600 }}>From:</span>
                <span style={{ color: '#6B7280', fontSize: '0.8125rem' }}>
                  {settings.smtpFromName || settings.siteTitle || 'JodiMaker'} &lt;{settings.smtpFromEmail || settings.smtpUser || 'orders@jodimaker.com'}&gt;
                </span>
              </div>
            </div>

            {/* Email Canvas Preview */}
            <div style={{ background: '#f9fafb', borderRadius: '0.5rem', padding: '1rem', overflowX: 'auto', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div
                dangerouslySetInnerHTML={{ __html: renderPreviewHtml() }}
              />
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

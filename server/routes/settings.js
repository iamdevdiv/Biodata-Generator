import express from 'express'
import Settings from '../models/Settings.js'
import { requireAuth } from '../middleware/auth.js'
import { requireSuperAdmin } from '../middleware/superadmin.js'
import { uploadQR } from '../middleware/upload.js'

const router = express.Router()
const BASE_URL = process.env.SERVER_URL || 'http://localhost:3001'

function normalizeSettingsOutput(s) {
  if (!s) return s
  const cleanUrl = (url) => {
    if (!url || typeof url !== 'string') return ''
    return url.replace(/^https?:\/\/[^/]+/, '')
  }
  const obj = s.toObject ? s.toObject() : { ...s }
  obj.smtpPassSet = Boolean(obj.smtpPass)
  delete obj.smtpPass
  if (obj.manualUpiQrUrl) {
    obj.manualUpiQrUrl = cleanUrl(obj.manualUpiQrUrl)
  }
  return obj
}

// GET /api/settings/public — public site settings for customer frontend
router.get('/public', async (_req, res) => {
  try {
    const settings = await Settings.getSettings()
    const cleanQr = settings.manualUpiQrUrl
      ? settings.manualUpiQrUrl.replace(/^https?:\/\/[^/]+/, '')
      : ''
    res.json({
      siteTitle: settings.siteTitle,
      supportEmail: settings.supportEmail,
      supportPhone: settings.supportPhone,
      supportWhatsApp: settings.supportWhatsApp,
      paymentMode: settings.paymentMode,
      razorpayEnabled: settings.razorpayEnabled,
      manualEnabled: settings.manualEnabled,
      manualUpiId: settings.manualUpiId,
      manualUpiQrUrl: cleanQr,
      manualPayeeName: settings.manualPayeeName,
      referralEnabled: settings.referralEnabled,
      referralAmount: settings.referralAmount,
      dataRetentionDays: settings.dataRetentionDays || 30,
      razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim().replace(/^["']|["']$/g, ''),
      tawkEnabled: settings.tawkEnabled !== false,
      tawkPropertyId: (process.env.TAWK_PROPERTY_ID || '').trim().replace(/^["']|["']$/g, ''),
      tawkWidgetId: (process.env.TAWK_WIDGET_ID || '').trim().replace(/^["']|["']$/g, ''),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/settings — full settings (admin/superadmin)
router.get('/', requireAuth, async (_req, res) => {
  try {
    const settings = await Settings.getSettings()
    res.json({
      settings: {
        ...normalizeSettingsOutput(settings),
        tawkConfigured: Boolean(process.env.TAWK_PROPERTY_ID || process.env.TAWK_WIDGET_ID),
      }
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/settings — update settings (admin/superadmin)
router.patch('/', requireAuth, uploadQR.single('manualUpiQr'), async (req, res) => {
  try {
    const settings = await Settings.getSettings()

    const allowed = [
      'paymentMode', 'razorpayEnabled', 'manualEnabled',
      'manualUpiId', 'manualPayeeName',
      'referralEnabled', 'referralAmount',
      'dataRetentionDays',
      'siteTitle', 'supportEmail', 'supportPhone', 'supportWhatsApp',
      'smtpHost', 'smtpPort', 'smtpSecure', 'smtpUser', 'smtpPass',
      'smtpFromName', 'smtpFromEmail', 'emailSubject', 'emailBody',
      'autoSendRazorpayEmail',
      'tawkEnabled',
    ]

    for (const key of allowed) {
      // A blank password field means: keep the saved one
      if (key === 'smtpPass' && !req.body[key]) continue
      if (req.body[key] !== undefined) {
        // coerce booleans and numbers sent as strings
        if (['razorpayEnabled', 'manualEnabled', 'referralEnabled', 'smtpSecure', 'autoSendRazorpayEmail', 'tawkEnabled'].includes(key)) {
          settings[key] = req.body[key] === 'true' || req.body[key] === true
        } else if (['referralAmount', 'dataRetentionDays', 'smtpPort'].includes(key)) {
          settings[key] = Number(req.body[key])
        } else {
          settings[key] = req.body[key]
        }
      }
    }

    // Handle QR image upload
    if (req.file) {
      settings.manualUpiQrPath = req.file.path
      settings.manualUpiQrUrl  = `/uploads/qr/${req.file.filename}`
    }

    await settings.save()
    res.json({ settings: normalizeSettingsOutput(settings) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/settings/delivery/test — test SMTP configuration & optionally send a test email
router.post('/delivery/test', requireAuth, async (req, res) => {
  try {
    const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass, smtpFromName, smtpFromEmail, testEmail } = req.body
    
    // If not all credentials are provided in body, load from DB settings as fallback
    const saved = await Settings.getSettings().catch(() => null)
    const customConfig = {
      host: smtpHost || saved?.smtpHost || process.env.SMTP_HOST,
      port: Number(smtpPort) || Number(saved?.smtpPort) || Number(process.env.SMTP_PORT) || 465,
      secure: smtpSecure !== undefined
        ? (smtpSecure === 'true' || smtpSecure === true)
        : (saved?.smtpSecure !== undefined ? saved.smtpSecure : true),
      auth: {
        user: smtpUser || saved?.smtpUser || process.env.SMTP_USER,
        pass: smtpPass || saved?.smtpPass || process.env.SMTP_PASS,
      },
      fromName: smtpFromName || saved?.smtpFromName || saved?.siteTitle || 'JodiMaker',
      fromEmail: smtpFromEmail || saved?.smtpFromEmail || smtpUser || saved?.smtpUser || process.env.SMTP_USER,
    }

    const { testSmtpConnection } = await import('../services/mailer.js')
    await testSmtpConnection(customConfig, testEmail)

    res.json({
      success: true,
      message: `SMTP connection test succeeded! ${testEmail ? `Test email sent to ${testEmail}` : ''}`,
    })
  } catch (err) {
    res.status(400).json({ error: err.message || 'SMTP connection failed' })
  }
})

export default router

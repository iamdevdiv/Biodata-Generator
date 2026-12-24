import express from 'express'
import crypto from 'crypto'
import Razorpay from 'razorpay'
import Order from '../models/Order.js'
import Settings from '../models/Settings.js'
import Coupon from '../models/Coupon.js'
import Referral from '../models/Referral.js'
import Template from '../models/Template.js'
import { sameSecret } from '../utils/fileLinks.js'
import { uploadScreenshot } from '../middleware/upload.js'
import { generateBiodata } from '../services/biodata.generator.js'

const router = express.Router()

function getRazorpay() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim().replace(/^["']|["']$/g, '')
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim().replace(/^["']|["']$/g, '')

  if (!keyId || !keySecret) {
    throw new Error('Razorpay API keys (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET) are missing in server .env')
  }
  return new Razorpay({
    key_id:     keyId,
    key_secret: keySecret,
  })
}

function normalizeMobile(phone) {
  if (!phone || typeof phone !== 'string') return ''
  return phone.replace(/[\s\-()]/g, '')
}

function validateCustomerDetails(customerName, customerPhone, customerEmail) {
  if (!customerName || typeof customerName !== 'string' || !customerName.trim()) {
    return 'Customer name is required'
  }
  if (!customerPhone || typeof customerPhone !== 'string' || !customerPhone.trim()) {
    return 'Customer mobile number is required'
  }
  const cleanPhone = normalizeMobile(customerPhone)
  if (!/^(\+91)?[0-9]{10}$/.test(cleanPhone)) {
    return 'Valid mobile number is required'
  }
  if (!customerEmail || typeof customerEmail !== 'string' || !customerEmail.trim()) {
    return 'Customer email address is required'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
    return 'Valid email address is required'
  }
  return null
}

// ── Helper: compute final amount after discounts ──────────
async function computeAmount(templateId, couponCode, referralCode, settings) {
  const template = await Template.findOne(
    /^[a-f\d]{24}$/i.test(templateId || '') ? { _id: templateId } : { sourceId: templateId }
  )
  if (!template) throw new Error('Template not found')

  let amount = template.price || 0
  let couponDiscount = 0
  let referralDiscount = 0
  const cleanCoupon = couponCode ? couponCode.trim().toUpperCase() : ''
  const cleanReferral = referralCode ? referralCode.trim().toUpperCase() : ''

  // Referral discount is evaluated first
  if (cleanReferral && settings.referralEnabled) {
    const ref = await Referral.findOne({ code: cleanReferral })
    if (ref) {
      referralDiscount = settings.referralAmount || 50
    }
  }

  // Coupon (ONLY if referral discount is NOT active — if referral is applied, coupon is not applied)
  if (!referralDiscount && cleanCoupon) {
    const coupon = await Coupon.findOne({ code: cleanCoupon })
    if (coupon) {
      const { valid } = coupon.isValid(amount)
      if (valid) {
        couponDiscount = coupon.computeDiscount(amount)
      }
    }
  }

  const finalReferralCode = referralDiscount > 0 ? cleanReferral : undefined
  const finalCouponCode = (!referralDiscount && couponDiscount > 0) ? cleanCoupon : undefined
  const finalAmount = Math.max(0, amount - couponDiscount - referralDiscount)

  return {
    baseAmount: amount,
    couponDiscount,
    referralDiscount,
    finalAmount,
    template,
    appliedCouponCode: finalCouponCode,
    appliedReferralCode: finalReferralCode,
  }
}

import {
  getOrCreateReferralForCustomer,
  recordPendingReferralOrder,
  creditDeliveredReferralOrder,
  cancelReferralOrder,
} from '../utils/referralHelper.js'

// ── GET /api/payment/settings/public — for frontend ───────
router.get('/settings/public', async (_req, res) => {
  try {
    const settings = await Settings.getSettings()
    res.json({
      siteTitle:         settings.siteTitle || 'JodiMaker',
      supportEmail:      settings.supportEmail || '',
      supportPhone:      settings.supportPhone || '',
      supportWhatsApp:   settings.supportWhatsApp || '',
      paymentMode:       settings.paymentMode,
      razorpayEnabled:   settings.razorpayEnabled,
      manualEnabled:     settings.manualEnabled,
      manualUpiId:       settings.manualUpiId,
      manualUpiQrUrl:    settings.manualUpiQrUrl ? settings.manualUpiQrUrl.replace(/^https?:\/\/[^/]+/, '') : '',
      manualPayeeName:   settings.manualPayeeName,
      referralEnabled:   settings.referralEnabled,
      referralAmount:    settings.referralAmount,
      dataRetentionDays: settings.dataRetentionDays || 30,
      razorpayKeyId:     (process.env.RAZORPAY_KEY_ID || '').trim().replace(/^["']|["']$/g, ''),
      tawkEnabled:       settings.tawkEnabled !== false,
      tawkPropertyId:    (process.env.TAWK_PROPERTY_ID || '').trim().replace(/^["']|["']$/g, ''),
      tawkWidgetId:      (process.env.TAWK_WIDGET_ID || '').trim().replace(/^["']|["']$/g, ''),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── POST /api/payment/razorpay/order ──────────────────────
router.post('/razorpay/order', async (req, res) => {
  try {
    const { templateId, couponCode, referralCode, customerName, customerPhone, customerEmail, formData, customLayout } = req.body

    const custErr = validateCustomerDetails(customerName, customerPhone, customerEmail)
    if (custErr) {
      return res.status(400).json({ error: custErr })
    }

    const settings = await Settings.getSettings()
    if (!settings.razorpayEnabled) {
      return res.status(400).json({ error: 'Razorpay payments are currently disabled' })
    }

    const { baseAmount, couponDiscount, referralDiscount, finalAmount, template, appliedCouponCode, appliedReferralCode } =
      await computeAmount(templateId, couponCode, referralCode, settings)

    const rzp = getRazorpay()
    const rpOrder = await rzp.orders.create({
      amount: Math.round(finalAmount * 100),  // in paise
      currency: 'INR',
      receipt: `JM-${Date.now()}`,
    })

    // Extract customLayout if passed in payload or embedded in formData
    const parsedLayout = customLayout || (formData && formData.customLayout) || {}

    // Create pending order in DB
    const order = await Order.create({
      customerName,
      customerPhone: normalizeMobile(customerPhone),
      customerEmail,
      templateId: template._id,
      templateName: template.name,
      customLayout: parsedLayout,
      paymentMode: 'razorpay',
      amount: finalAmount,
      couponCode: appliedCouponCode,
      couponDiscount,
      referralCode: appliedReferralCode,
      referralDiscount,
      razorpayOrderId: rpOrder.id,
      formDataSnapshot: formData,
    })

    // Apply coupon usage
    if (appliedCouponCode && couponDiscount > 0) {
      await Coupon.findOneAndUpdate(
        { code: appliedCouponCode },
        { $inc: { usedCount: 1 } }
      )
    }

    res.json({
      razorpayOrderId: rpOrder.id,
      amount: finalAmount,
      baseAmount,
      couponDiscount,
      referralDiscount,
      currency: 'INR',
      orderId: order.orderId,
      accessKey: order.accessKey,
      key: (process.env.RAZORPAY_KEY_ID || '').trim().replace(/^["']|["']$/g, ''),
    })
  } catch (err) {
    console.error('❌ [RAZORPAY ORDER ERROR]:', err)
    res.status(500).json({ error: err.message || 'Failed to create Razorpay order' })
  }
})

// ── POST /api/payment/razorpay/verify ────────────────────
router.post('/razorpay/verify', async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body
    if (![razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId].every(v => typeof v === 'string' && v)) {
      return res.status(400).json({ error: 'Missing payment details' })
    }

    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim().replace(/^["']|["']$/g, '')
    if (!keySecret) return res.status(500).json({ error: 'Payments are not configured' })
    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex')

    if (!sameSecret(razorpay_signature, expectedSig)) {
      return res.status(400).json({ error: 'Invalid payment signature' })
    }

    // Look the order up by the Razorpay order that was paid, so one payment cannot confirm another order
    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id }).populate('templateId')
    if (!order || order.orderId !== orderId) return res.status(400).json({ error: 'Payment does not match this order' })

    order.razorpayPaymentId = razorpay_payment_id
    order.razorpaySignature = razorpay_signature
    order.paymentStatus = 'verified'
    order.status = 'delivered'
    order.deliveredAt = new Date()
    await order.save()

    const settings = await Settings.getSettings()

    // Generate referral code for this customer & record pending referral for referring party
    const customerRef = await getOrCreateReferralForCustomer(order.customerName, order.customerPhone, order.customerEmail, settings)
    if (customerRef?.code) {
      order.customerReferralCode = customerRef.code
    }
    if (order.referralCode) {
      await recordPendingReferralOrder(order.referralCode, order, settings)
    }

    // Generate biodata immediately for Razorpay orders
    try {
      const result = await generateBiodata(order)
      order.biodataJpgPath = result.jpgPath
      order.biodataPdfPath = result.pdfPath
      order.biodataJpgUrl  = result.jpgUrl ? result.jpgUrl.replace(/^https?:\/\/[^/]+/, '') : ''
      order.biodataPdfUrl  = result.pdfUrl ? result.pdfUrl.replace(/^https?:\/\/[^/]+/, '') : ''
      order.status = 'delivered'
      order.deliveredAt = new Date()

      // Check if auto-send for Razorpay payments is enabled in settings (disabled by default)
      if (settings?.autoSendRazorpayEmail && order.customerEmail) {
        try {
          const { sendBiodataEmail } = await import('../services/mailer.js')
          await sendBiodataEmail(order)
          order.deliverySentAt = new Date()
          order.deliveryEmail = order.customerEmail
        } catch (mailErr) {
          console.warn('[MAILER] Auto-send email failed for order', order.orderId, mailErr.message)
        }
      }

      await order.save()
    } catch (genErr) {
      console.error('❌ [BIODATA GENERATION FAILED]:', genErr)
    }

    res.json({ success: true, orderId: order.orderId, referralCode: customerRef?.code })
  } catch (err) {
    console.error('❌ [RAZORPAY VERIFY ERROR]:', err)
    res.status(500).json({ error: err.message || 'Payment verification failed' })
  }
})

// ── POST /api/payment/razorpay/webhook ───────────────────
router.post('/razorpay/webhook', async (req, res) => {
  try {
    const sig = req.headers['x-razorpay-signature']
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(req.rawBody || Buffer.from(JSON.stringify(req.body)))
      .digest('hex')

    if (sig !== expected) return res.status(400).send('Invalid signature')

    const event = req.body // already parsed by express.json
    if (event.event === 'payment.captured') {
      const payment = event.payload.payment.entity
      await Order.findOneAndUpdate(
        { razorpayOrderId: payment.order_id },
        { paymentStatus: 'verified', razorpayPaymentId: payment.id }
      )
    }
    res.json({ received: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── POST /api/payment/manual/submit ──────────────────────
router.post('/manual/submit', (req, res, next) => {
  uploadScreenshot.single('screenshot')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Failed to upload payment screenshot' })
    }
    next()
  })
}, async (req, res) => {
  try {
    const settings = await Settings.getSettings()
    if (!settings.manualEnabled) {
      return res.status(400).json({ error: 'Manual payments are currently disabled' })
    }

    const {
      templateId, couponCode, referralCode,
      customerName, customerPhone, customerEmail,
      formData, customLayout,
    } = req.body

    const custErr = validateCustomerDetails(customerName, customerPhone, customerEmail)
    if (custErr) {
      return res.status(400).json({ error: custErr })
    }

    const { baseAmount, couponDiscount, referralDiscount, finalAmount, template, appliedCouponCode, appliedReferralCode } =
      await computeAmount(templateId, couponCode, referralCode, settings)

    if (!req.file && finalAmount > 0) {
      return res.status(400).json({ error: 'Payment screenshot required' })
    }

    const screenshotUrl = req.file ? `/uploads/screenshots/${req.file.filename}` : undefined
    const parsedFormData = typeof formData === 'string' ? JSON.parse(formData || '{}') : (formData || {})
    const parsedLayout = customLayout ? (typeof customLayout === 'string' ? JSON.parse(customLayout) : customLayout) : (parsedFormData.customLayout || {})

    const order = await Order.create({
      customerName,
      customerPhone: normalizeMobile(customerPhone),
      customerEmail,
      templateId: template._id,
      templateName: template.name,
      customLayout: parsedLayout,
      paymentMode: 'manual',
      amount: finalAmount,
      couponCode: appliedCouponCode,
      couponDiscount,
      referralCode: appliedReferralCode,
      referralDiscount,
      screenshotPath: req.file?.path,
      screenshotUrl,
      formDataSnapshot: parsedFormData,
    })

    if (appliedCouponCode && couponDiscount > 0) {
      await Coupon.findOneAndUpdate(
        { code: appliedCouponCode },
        { $inc: { usedCount: 1 } }
      )
    }

    // Generate referral code for this customer
    const customerRef = await getOrCreateReferralForCustomer(customerName, customerPhone, customerEmail, settings)
    if (customerRef?.code) {
      order.customerReferralCode = customerRef.code
      await order.save()
    }
    if (appliedReferralCode) {
      await recordPendingReferralOrder(appliedReferralCode, order, settings)
    }

    res.status(201).json({ success: true, orderId: order.orderId, accessKey: order.accessKey, referralCode: customerRef?.code })
  } catch (err) {
    console.error('❌ [MANUAL PAYMENT ERROR]:', err)
    res.status(500).json({ error: err.message || 'Manual payment submission failed' })
  }
})

export default router

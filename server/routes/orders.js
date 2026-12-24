import express from 'express'
import Order from '../models/Order.js'
import Referral from '../models/Referral.js'
import Settings from '../models/Settings.js'
import { requireAuth } from '../middleware/auth.js'
import { sameSecret } from '../utils/fileLinks.js'
import { requireSuperAdmin } from '../middleware/superadmin.js'

const router = express.Router()

// GET /api/orders — list all orders (admin)
router.get('/', requireAuth, async (req, res) => {
  try {
    const {
      status, paymentMode, paymentStatus,
      page = 1, limit = 20, search,
    } = req.query

    const filter = {}
    if (status) filter.status = status
    if (paymentMode) filter.paymentMode = paymentMode
    if (paymentStatus) filter.paymentStatus = paymentStatus
    if (search) {
      filter.$or = [
        { orderId: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { customerPhone: { $regex: search, $options: 'i' } },
        { customerEmail: { $regex: search, $options: 'i' } },
      ]
    }

    const total = await Order.countDocuments(filter)
    const orders = await Order.find(filter)
      .select('-formDataSnapshot')   // exclude heavy snapshot from list view
      .populate('templateId', 'name thumbnail')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))

    res.json({ orders: orders.map(normalizeOrder), total, page: Number(page), limit: Number(limit) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Helper to safely query orders by MongoDB _id or orderId without CastError
function getOrderQuery(id) {
  const isObjectId = /^[a-f\d]{24}$/i.test(id || '')
  return isObjectId ? { $or: [{ _id: id }, { orderId: id }] } : { orderId: id }
}

import {
  getOrCreateReferralForCustomer,
  creditDeliveredReferralOrder,
  cancelReferralOrder,
} from '../utils/referralHelper.js'

function normalizeOrder(order) {
  if (!order) return order
  const obj = order.toObject ? order.toObject() : { ...order }
  if (obj.biodataPdfUrl) obj.biodataPdfUrl = obj.biodataPdfUrl.replace(/^https?:\/\/[^/]+/, '')
  if (obj.biodataJpgUrl) obj.biodataJpgUrl = obj.biodataJpgUrl.replace(/^https?:\/\/[^/]+/, '')
  if (obj.screenshotUrl) obj.screenshotUrl = obj.screenshotUrl.replace(/^https?:\/\/[^/]+/, '')
  return obj
}

// GET /api/orders/public/:orderId — public status and download links
router.get('/public/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne(getOrderQuery(req.params.orderId))
      .select('orderId accessKey status paymentStatus paymentMode customerName customerPhone customerEmail customerReferralCode biodataJpgUrl biodataPdfUrl createdAt')

    if (!order || !sameSecret(req.query.key, order.accessKey)) return res.status(404).json({ error: 'Order not found' })

    const settings = await Settings.getSettings()
    let referral = null
    if (order.customerReferralCode) {
      referral = {
        code: order.customerReferralCode,
        amount: settings?.referralAmount || 50,
        enabled: settings?.referralEnabled ?? true,
      }
    }

    res.json({ order: normalizeOrder(order), referral })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/orders/:id — full order detail (admin)
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const order = await Order.findOne(getOrderQuery(req.params.id)).populate('templateId')
    if (!order) return res.status(404).json({ error: 'Order not found' })
    res.json({ order: normalizeOrder(order) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/orders/:id/status — update order status (admin)
router.patch('/:id/status', requireAuth, async (req, res) => {
  try {
    const { status, paymentStatus, adminNotes } = req.body
    const allowed = ['pending', 'processing', 'delivered', 'rejected']
    if (status && !allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' })
    }

    const update = { ...(adminNotes !== undefined && { adminNotes }) }
    if (status) {
      update.status = status
      if (status === 'delivered') update.deliveredAt = new Date()
      if (status === 'rejected') update.rejectedAt = new Date()
    }
    if (paymentStatus && ['pending', 'verified', 'failed'].includes(paymentStatus)) {
      update.paymentStatus = paymentStatus
    }

    const order = await Order.findOneAndUpdate(
      getOrderQuery(req.params.id),
      update,
      { returnDocument: 'after' }
    )
    if (!order) return res.status(404).json({ error: 'Order not found' })

    // If delivered — credit referral to referrer's available balance!
    const settings = await Settings.getSettings()
    if (status === 'delivered') {
      await creditDeliveredReferralOrder(order._id, settings)
    } else if (status === 'rejected') {
      await cancelReferralOrder(order._id)
    }

    res.json({ order: normalizeOrder(order) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Helper function to handle payment status updates (supports both /:id/payment and /:id/payment-status)
async function handlePaymentStatusUpdate(req, res) {
  try {
    const { paymentStatus } = req.body
    if (!['verified', 'failed', 'pending'].includes(paymentStatus)) {
      return res.status(400).json({ error: 'Invalid paymentStatus' })
    }

    const existing = await Order.findOne(getOrderQuery(req.params.id))
    if (!existing) return res.status(404).json({ error: 'Order not found' })

    const update = { paymentStatus }
    // If moving to verified and order was pending, advance status to delivered
    if (paymentStatus === 'verified') {
      update.status = 'delivered'
      update.deliveredAt = new Date()
    } else if (paymentStatus === 'failed') {
      update.status = 'rejected'
      update.rejectedAt = new Date()
    }

    const order = await Order.findOneAndUpdate(
      getOrderQuery(req.params.id),
      update,
      { returnDocument: 'after' }
    )
    if (!order) return res.status(404).json({ error: 'Order not found' })
    await order.populate('templateId')

    // If verified and files not generated yet, automatically generate biodata
    if (paymentStatus === 'verified' && !order.biodataPdfUrl) {
      try {
        const { generateBiodata } = await import('../services/biodata.generator.js')
        const result = await generateBiodata(order)
        order.biodataJpgPath = result.jpgPath
        order.biodataPdfPath = result.pdfPath
        order.biodataJpgUrl = result.jpgUrl ? result.jpgUrl.replace(/^https?:\/\/[^/]+/, '') : ''
        order.biodataPdfUrl = result.pdfUrl ? result.pdfUrl.replace(/^https?:\/\/[^/]+/, '') : ''
        order.status = 'delivered'
        order.deliveredAt = new Date()
        await order.save()
      } catch (genErr) {
        console.error('❌ Auto biodata generation on payment verification failed:', genErr)
      }
    }

    // If verified, credit referral reward to referrer
    const settings = await Settings.getSettings()
    if (paymentStatus === 'verified') {
      await creditDeliveredReferralOrder(order._id, settings)
    } else if (paymentStatus === 'failed') {
      await cancelReferralOrder(order._id)
    }

    res.json({ order: normalizeOrder(order) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

// PATCH /api/orders/:id/payment — manual payment review (verify or reject screenshot)
router.patch('/:id/payment', requireAuth, handlePaymentStatusUpdate)

// PATCH /api/orders/:id/payment-status — update payment status explicitly (admin)
router.patch('/:id/payment-status', requireAuth, handlePaymentStatusUpdate)

// PATCH /api/orders/:id/layout — update custom layout for an order & regenerate files (admin)
router.patch('/:id/layout', requireAuth, async (req, res) => {
  try {
    const { layout } = req.body
    if (!layout || typeof layout !== 'object') {
      return res.status(400).json({ error: 'Valid layout object is required' })
    }

    const order = await Order.findOne(getOrderQuery(req.params.id)).populate('templateId')
    if (!order) return res.status(404).json({ error: 'Order not found' })
    if (order.biodataDeleted) {
      return res.status(410).json({ error: 'Biodata data has been deleted (retention expired)' })
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      order._id,
      { $set: { customLayout: layout } },
      { new: true }
    ).populate('templateId')

    // Regenerate files with the new layout
    const { generateBiodata } = await import('../services/biodata.generator.js')
    const result = await generateBiodata(updatedOrder)

    const finalOrder = await Order.findByIdAndUpdate(
      order._id,
      {
        $set: {
          biodataJpgPath: result.jpgPath,
          biodataPdfPath: result.pdfPath,
          biodataJpgUrl:  result.jpgUrl,
          biodataPdfUrl:  result.pdfUrl,
        },
      },
      { new: true }
    ).populate('templateId')

    res.json({ order: finalOrder })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/orders/:id/data — update biodata form data for an order & regenerate files (admin)
router.patch('/:id/data', requireAuth, async (req, res) => {
  try {
    const { formData } = req.body
    if (!formData || typeof formData !== 'object') {
      return res.status(400).json({ error: 'Valid formData object is required' })
    }

    const order = await Order.findOne(getOrderQuery(req.params.id)).populate('templateId')
    if (!order) return res.status(404).json({ error: 'Order not found' })
    if (order.biodataDeleted) {
      return res.status(410).json({ error: 'Biodata data has been deleted (retention expired)' })
    }

    // Validate format if mobile, whatsapp, or email are provided
    if (formData.mobile && typeof formData.mobile === 'string' && formData.mobile.trim()) {
      const cleanMobile = formData.mobile.replace(/[\s\-()]/g, '')
      if (!/^(\+91)?[0-9]{10}$/.test(cleanMobile)) {
        return res.status(400).json({ error: 'Please enter a valid mobile number' })
      }
      formData.mobile = cleanMobile
    }
    if (formData.whatsapp && typeof formData.whatsapp === 'string' && formData.whatsapp.trim()) {
      const cleanWhatsapp = formData.whatsapp.replace(/[\s\-()]/g, '')
      if (!/^(\+91)?[0-9]{10}$/.test(cleanWhatsapp)) {
        return res.status(400).json({ error: 'Please enter a valid WhatsApp number' })
      }
      formData.whatsapp = cleanWhatsapp
    }
    if (formData.email && typeof formData.email === 'string' && formData.email.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
        return res.status(400).json({ error: 'Please enter a valid email address' })
      }
      formData.email = formData.email.trim()
    }

    // Merge updated fields into formDataSnapshot ONLY (customer details remain fixed)
    const mergedSnapshot = { ...(order.formDataSnapshot || {}), ...formData }
    const updatePayload = {
      formDataSnapshot: mergedSnapshot,
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      order._id,
      { $set: updatePayload },
      { new: true }
    ).populate('templateId')

    // Regenerate JPG & PDF files with updated field values
    const { generateBiodata } = await import('../services/biodata.generator.js')
    const result = await generateBiodata(updatedOrder)

    const finalOrder = await Order.findByIdAndUpdate(
      order._id,
      {
        $set: {
          biodataJpgPath: result.jpgPath,
          biodataPdfPath: result.pdfPath,
          biodataJpgUrl:  result.jpgUrl,
          biodataPdfUrl:  result.pdfUrl,
        },
      },
      { new: true }
    ).populate('templateId')

    res.json({ order: finalOrder })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/orders/:id/regenerate — regenerate biodata files (admin)
router.post('/:id/regenerate', requireAuth, async (req, res) => {
  try {
    const order = await Order.findOne(getOrderQuery(req.params.id)).populate('templateId')
    if (!order) return res.status(404).json({ error: 'Order not found' })
    if (order.biodataDeleted) {
      return res.status(410).json({ error: 'Biodata data has been deleted (retention expired)' })
    }

    const { generateBiodata } = await import('../services/biodata.generator.js')
    const result = await generateBiodata(order)

    const updated = await Order.findByIdAndUpdate(order._id, {
      biodataJpgPath: result.jpgPath,
      biodataPdfPath: result.pdfPath,
      biodataJpgUrl:  result.jpgUrl,
      biodataPdfUrl:  result.pdfUrl,
      status: 'processing',
    }, { returnDocument: 'after' })

    res.json({ order: updated })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/orders/:id/send-email — send biodata email to customer (admin)
router.post('/:id/send-email', requireAuth, async (req, res) => {
  try {
    const { email } = req.body
    const order = await Order.findOne(getOrderQuery(req.params.id)).populate('templateId')
    if (!order) return res.status(404).json({ error: 'Order not found' })
    if (order.paymentStatus !== 'verified') {
      return res.status(400).json({ error: 'Cannot send email: Order payment status must be "Verified" before sending biodata files.' })
    }
    if (order.biodataDeleted) {
      return res.status(410).json({ error: 'Biodata data has been deleted (retention expired)' })
    }

    const recipientEmail = (email || order.customerEmail || order.formDataSnapshot?.email || '').trim()
    if (!recipientEmail) {
      return res.status(400).json({ error: 'No recipient email address found. Please provide an email address.' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' })
    }

    const fs = await import('fs')
    // If files are not generated or missing, generate them now
    if (!order.biodataPdfPath || !order.biodataJpgPath || !fs.existsSync(order.biodataPdfPath) || !fs.existsSync(order.biodataJpgPath)) {
      const { generateBiodata } = await import('../services/biodata.generator.js')
      const result = await generateBiodata(order)
      order.biodataJpgPath = result.jpgPath
      order.biodataPdfPath = result.pdfPath
      order.biodataJpgUrl  = result.jpgUrl
      order.biodataPdfUrl  = result.pdfUrl
      await order.save()
    }

    const { sendBiodataEmail } = await import('../services/mailer.js')
    await sendBiodataEmail(order, recipientEmail)

    const updated = await Order.findByIdAndUpdate(order._id, {
      $set: {
        deliveryEmail: recipientEmail,
        deliverySentAt: new Date(),
      }
    }, { new: true }).populate('templateId')

    res.json({
      success: true,
      message: `Biodata email sent successfully to ${recipientEmail}!`,
      order: updated,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/orders/:id/deliver — mark delivered + optionally email customer (admin)
router.post('/:id/deliver', requireAuth, async (req, res) => {
  try {
    const order = await Order.findOne(getOrderQuery(req.params.id))
    if (!order) return res.status(404).json({ error: 'Order not found' })

    order.status = 'delivered'
    order.deliveredAt = new Date()
    await order.save()

    // For manual payment orders, admin handles email manually
    // For razorpay orders — auto email is triggered by payment webhook, not here
    res.json({ order })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/orders/:id — permanently delete order (superadmin only)
router.delete('/:id', requireAuth, requireSuperAdmin, async (req, res) => {
  try {
    const order = await Order.findOne(getOrderQuery(req.params.id))
    if (!order) return res.status(404).json({ error: 'Order not found' })

    const fs = await import('fs')
    // Remove generated files from disk
    if (order.biodataPdfPath && fs.existsSync(order.biodataPdfPath)) {
      try { fs.unlinkSync(order.biodataPdfPath) } catch { /* ignore */ }
    }
    if (order.biodataJpgPath && fs.existsSync(order.biodataJpgPath)) {
      try { fs.unlinkSync(order.biodataJpgPath) } catch { /* ignore */ }
    }
    if (order.screenshotPath && fs.existsSync(order.screenshotPath)) {
      try { fs.unlinkSync(order.screenshotPath) } catch { /* ignore */ }
    }

    // Cancel referral credit if any
    await cancelReferralOrder(order._id)

    await Order.findByIdAndDelete(order._id)

    res.json({ success: true, message: `Order ${order.orderId} deleted successfully.` })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router

import express from 'express'
import Referral from '../models/Referral.js'
import Settings from '../models/Settings.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// GET /api/referral/validate?code=XXX — public
router.get('/validate', async (req, res) => {
  try {
    const { code } = req.query
    if (!code) return res.status(400).json({ error: 'Code required' })

    const settings = await Settings.getSettings()
    if (!settings.referralEnabled) {
      return res.status(400).json({ error: 'Referral program is not active' })
    }

    const ref = await Referral.findOne({ code: code.toUpperCase() })
    if (!ref) return res.status(404).json({ error: 'Invalid referral code' })

    res.json({
      valid: true,
      code: ref.code,
      discount: settings.referralAmount,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/referral/my?phone=XXX | email=YYY | code=ZZZ — get referral info
router.get('/my', async (req, res) => {
  try {
    const { phone, email, code, query } = req.query
    const searchTerm = query || phone || email || code
    if (!searchTerm) return res.status(400).json({ error: 'Phone, email, or referral code is required' })

    const clean = searchTerm.trim()
    const orFilters = [
      { code: clean.toUpperCase() },
      { ownerPhone: clean },
      { ownerEmail: clean.toLowerCase() },
    ]

    const ref = await Referral.findOne({ $or: orFilters })
    if (!ref) return res.status(404).json({ error: 'No referral account found matching your details' })

    const settings = await Settings.getSettings()
    
    // Calculate pending rewards from orders currently in process/delivery
    const pendingClearance = (ref.redeemedOrders || [])
      .filter(item => typeof item === 'object' && item.status === 'pending')
      .reduce((sum, item) => sum + (item.rewardAmount || settings.referralAmount || 50), 0)

    const redemptions = (ref.redeemedOrders || []).map(item => {
      if (typeof item === 'object' && (item.orderNumber || item.status)) {
        return {
          orderNumber: item.orderNumber || 'Order',
          customerName: item.customerName || '',
          rewardAmount: item.rewardAmount || settings.referralAmount || 50,
          status: item.status || 'credited',
          createdAt: item.createdAt || new Date(),
        }
      }
      return {
        orderNumber: `JM-${String(item).slice(-6).toUpperCase()}`,
        customerName: '',
        rewardAmount: settings.referralAmount || 50,
        status: 'credited',
        createdAt: new Date(),
      }
    })

    res.json({
      code: ref.code,
      ownerName: ref.ownerName,
      ownerPhone: ref.ownerPhone,
      ownerEmail: ref.ownerEmail,
      rewardPerOrder: settings.referralAmount || 50,
      totalEarned: ref.totalEarned,
      pendingAmount: ref.pendingAmount,
      paidAmount: ref.paidAmount,
      pendingClearance,
      redeemedOrders: redemptions,
      payouts: (ref.payouts || []).map(p => ({
        amount: p.amount,
        upiId: p.upiId,
        utrNumber: p.utrNumber || '',
        status: p.status,
        requestedAt: p.requestedAt,
        processedAt: p.processedAt,
        notes: p.notes || '',
      })),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/referral/request-payout — customer requests payout
router.post('/request-payout', async (req, res) => {
  try {
    const { phone, email, code, upiId, amount } = req.body
    if (!phone && !email && !code) return res.status(400).json({ error: 'Mobile number, email, or referral code is required' })
    if (!upiId || !upiId.includes('@')) return res.status(400).json({ error: 'Valid UPI ID (e.g. 9876543210@upi or name@bank) is required' })

    const orFilters = []
    if (code) orFilters.push({ code: code.trim().toUpperCase() })
    if (phone) orFilters.push({ ownerPhone: phone.trim() })
    if (email) orFilters.push({ ownerEmail: email.trim().toLowerCase() })

    const ref = await Referral.findOne({ $or: orFilters })
    if (!ref) return res.status(404).json({ error: 'No referral account found' })
    if (ref.pendingAmount <= 0) return res.status(400).json({ error: 'No available reward balance to withdraw. Any in-progress orders must be delivered first.' })

    const requestedAmount = amount ? Math.min(Number(amount), ref.pendingAmount) : ref.pendingAmount
    if (requestedAmount <= 0) return res.status(400).json({ error: 'Invalid payout amount' })

    // Check if there is already a pending request
    const hasActivePending = ref.payouts.some(p => p.status === 'pending')
    if (hasActivePending) {
      return res.status(400).json({ error: 'You already have a pending payout request under review. Our team will transfer the funds shortly.' })
    }

    ref.payouts.push({
      amount: requestedAmount,
      upiId: upiId.trim(),
      status: 'pending',
      requestedAt: new Date(),
    })
    await ref.save()

    res.json({
      message: `Payout request for ₹${requestedAmount} submitted successfully. Our team will verify and transfer the funds to ${upiId.trim()} via UPI shortly.`,
      pendingAmount: ref.pendingAmount,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/referral/payouts — list all payout requests across all referrals (admin)
router.get('/payouts', requireAuth, async (req, res) => {
  try {
    const referrals = await Referral.find({ 'payouts.0': { $exists: true } }).sort({ updatedAt: -1 })
    const allPayouts = []

    for (const ref of referrals) {
      (ref.payouts || []).forEach((p, idx) => {
        allPayouts.push({
          referralId: ref._id,
          referralCode: ref.code,
          ownerName: ref.ownerName,
          ownerPhone: ref.ownerPhone,
          ownerEmail: ref.ownerEmail,
          payoutIndex: idx,
          amount: p.amount,
          upiId: p.upiId,
          status: p.status || 'pending',
          requestedAt: p.requestedAt,
          processedAt: p.processedAt,
          utrNumber: p.utrNumber || '',
          notes: p.notes || '',
        })
      })
    }

    // Sort: Pending first, then by requestedAt descending
    allPayouts.sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1
      if (a.status !== 'pending' && b.status === 'pending') return 1
      return new Date(b.requestedAt || 0) - new Date(a.requestedAt || 0)
    })

    res.json({ payouts: allPayouts })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/referral — list all referrals (admin)
router.get('/', requireAuth, async (req, res) => {
  try {
    const refs = await Referral.find({})
      .populate('redeemedOrders.orderId', 'orderId customerName status')
      .sort({ createdAt: -1 })

    const formatted = refs.map(ref => {
      const redemptions = (ref.redeemedOrders || []).map(item => {
        if (typeof item === 'object') {
          const popOrder = item.orderId && typeof item.orderId === 'object' ? item.orderId : null
          const rawId = popOrder?._id || item.orderId
          const orderNumber = item.orderNumber || popOrder?.orderId || (rawId ? `JM-${String(rawId).slice(-6).toUpperCase()}` : 'Order')
          const customerName = item.customerName || popOrder?.customerName || ''
          const plain = item.toObject ? item.toObject() : item
          return {
            ...plain,
            orderNumber,
            customerName,
            rewardAmount: plain.rewardAmount || 50,
            status: plain.status || 'credited',
          }
        }
        return {
          orderNumber: `JM-${String(item).slice(-6).toUpperCase()}`,
          customerName: '',
          rewardAmount: 50,
          status: 'credited',
        }
      })

      const pendingClearance = redemptions
        .filter(item => item.status === 'pending')
        .reduce((sum, item) => sum + (item.rewardAmount || 50), 0)

      return {
        ...ref.toObject(),
        redeemedOrders: redemptions,
        pendingClearance,
      }
    })
    res.json({ referrals: formatted })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/referral/payout/manual/:referralId/:payoutIndex — mark payout paid manually (admin)
router.post('/payout/manual/:referralId/:payoutIndex', requireAuth, async (req, res) => {
  try {
    const ref = await Referral.findById(req.params.referralId)
    if (!ref) return res.status(404).json({ error: 'Referral account not found' })

    const idx = Number(req.params.payoutIndex)
    const payout = ref.payouts[idx]
    if (!payout) return res.status(404).json({ error: 'Payout request not found' })
    if (payout.status === 'paid') return res.status(400).json({ error: 'Payout is already marked as paid' })

    const { utrNumber, notes } = req.body || {}
    ref.payouts[idx].status = 'paid'
    ref.payouts[idx].processedAt = new Date()
    ref.payouts[idx].processedBy = req.user._id
    ref.payouts[idx].utrNumber = (utrNumber || '').trim()
    ref.payouts[idx].notes = (notes || 'Manually transferred via UPI').trim()

    ref.pendingAmount = Math.max(0, ref.pendingAmount - payout.amount)
    ref.paidAmount = (ref.paidAmount || 0) + payout.amount
    await ref.save()

    res.json({ message: `Payout of ₹${payout.amount} marked as paid successfully!`, referral: ref })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/referral/payout/reject/:referralId/:payoutIndex — reject payout request (admin)
router.post('/payout/reject/:referralId/:payoutIndex', requireAuth, async (req, res) => {
  try {
    const ref = await Referral.findById(req.params.referralId)
    if (!ref) return res.status(404).json({ error: 'Referral account not found' })

    const idx = Number(req.params.payoutIndex)
    const payout = ref.payouts[idx]
    if (!payout) return res.status(404).json({ error: 'Payout request not found' })
    if (payout.status !== 'pending') return res.status(400).json({ error: 'Only pending payouts can be rejected' })

    const { reason } = req.body || {}
    ref.payouts[idx].status = 'rejected'
    ref.payouts[idx].processedAt = new Date()
    ref.payouts[idx].processedBy = req.user._id
    ref.payouts[idx].notes = (reason || 'Rejected by admin (Invalid UPI ID)').trim()

    await ref.save()

    res.json({ message: 'Payout request marked as rejected', referral: ref })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/referral — create custom referral code (admin)
router.post('/', requireAuth, async (req, res) => {
  try {
    const { code, ownerName, ownerPhone, ownerEmail } = req.body
    if (!code || !ownerName || !ownerPhone) {
      return res.status(400).json({ error: 'Code, owner name, and owner phone are required' })
    }

    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
    if (cleanCode.length < 3) {
      return res.status(400).json({ error: 'Referral code must be at least 3 characters long' })
    }

    const existing = await Referral.findOne({ code: cleanCode })
    if (existing) return res.status(400).json({ error: `Referral code "${cleanCode}" already exists` })

    const referral = await Referral.create({
      code: cleanCode,
      ownerName: ownerName.trim(),
      ownerPhone: ownerPhone.trim(),
      ownerEmail: ownerEmail ? ownerEmail.trim().toLowerCase() : '',
    })

    res.status(201).json({ message: 'Referral code created successfully', referral })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/referral/:id — update referral code / owner info (admin)
router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const { code, ownerName, ownerPhone, ownerEmail } = req.body
    const referral = await Referral.findById(req.params.id)
    if (!referral) return res.status(404).json({ error: 'Referral not found' })

    if (code && code.trim().toUpperCase() !== referral.code) {
      const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
      if (cleanCode.length < 3) {
        return res.status(400).json({ error: 'Referral code must be at least 3 characters long' })
      }
      const existing = await Referral.findOne({ code: cleanCode })
      if (existing) return res.status(400).json({ error: `Referral code "${cleanCode}" already in use` })
      referral.code = cleanCode
    }

    if (ownerName) referral.ownerName = ownerName.trim()
    if (ownerPhone) referral.ownerPhone = ownerPhone.trim()
    if (ownerEmail !== undefined) referral.ownerEmail = ownerEmail ? ownerEmail.trim().toLowerCase() : ''

    await referral.save()
    res.json({ message: 'Referral code updated successfully', referral })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/referral/:id — delete referral code (admin)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const referral = await Referral.findById(req.params.id)
    if (!referral) return res.status(404).json({ error: 'Referral not found' })

    if (referral.pendingAmount > 0) {
      return res.status(400).json({ error: `Cannot delete referral code with available reward balance (₹${referral.pendingAmount}). Process or clear payouts first.` })
    }

    await Referral.findByIdAndDelete(req.params.id)
    res.json({ success: true, message: 'Referral code deleted successfully' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router

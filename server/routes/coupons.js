import express from 'express'
import Coupon from '../models/Coupon.js'
import { requireAuth } from '../middleware/auth.js'
import { requireSuperAdmin } from '../middleware/superadmin.js'

const router = express.Router()

// GET /api/coupons/validate?code=XXX&amount=YYY — public validation
router.get('/validate', async (req, res) => {
  try {
    const { code, amount = 0 } = req.query
    if (!code) return res.status(400).json({ error: 'Code required' })

    const coupon = await Coupon.findOne({ code: code.toUpperCase() })
    if (!coupon) return res.status(404).json({ error: 'Invalid coupon code' })

    const { valid, reason } = coupon.isValid(Number(amount))
    if (!valid) return res.status(400).json({ error: reason })

    const discount = coupon.computeDiscount(Number(amount))
    res.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discount,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/coupons — list all (superadmin)
router.get('/', requireAuth, requireSuperAdmin, async (_req, res) => {
  try {
    const coupons = await Coupon.find({}).sort({ createdAt: -1 })
    res.json({ coupons })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/coupons — create (superadmin)
router.post('/', requireAuth, requireSuperAdmin, async (req, res) => {
  try {
    const coupon = await Coupon.create(req.body)
    res.status(201).json({ coupon })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/coupons/:id — update (superadmin)
router.patch('/:id', requireAuth, requireSuperAdmin, async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after' })
    if (!coupon) return res.status(404).json({ error: 'Coupon not found' })
    res.json({ coupon })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/coupons/:id (superadmin)
router.delete('/:id', requireAuth, requireSuperAdmin, async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id)
    res.json({ message: 'Deleted' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router

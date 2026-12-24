import express from 'express'
import Order from '../models/Order.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

// GET /api/stats — dashboard stats (admin)
router.get('/', requireAuth, async (_req, res) => {
  try {
    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      rejectedOrders,
      manualOrders,
      razorpayOrders,
      revenueResult,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments({ status: 'rejected' }),
      Order.countDocuments({ paymentMode: 'manual' }),
      Order.countDocuments({ paymentMode: 'razorpay' }),
      Order.aggregate([
        { $match: { paymentStatus: 'verified' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ])

    const totalRevenue = revenueResult[0]?.total || 0

    // Orders by day (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const ordersByDay = await Order.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          revenue: { $sum: '$amount' },
        },
      },
      { $sort: { _id: 1 } },
    ])

    // Revenue by template
    const revenueByTemplate = await Order.aggregate([
      { $match: { paymentStatus: 'verified' } },
      { $group: { _id: '$templateName', count: { $sum: 1 }, revenue: { $sum: '$amount' } } },
      { $sort: { revenue: -1 } },
      { $limit: 10 },
    ])

    res.json({
      totalOrders,
      pendingOrders,
      deliveredOrders,
      rejectedOrders,
      manualOrders,
      razorpayOrders,
      totalRevenue,
      ordersByDay,
      revenueByTemplate,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router

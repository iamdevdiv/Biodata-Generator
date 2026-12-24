/**
 * Data Retention Cleanup Service
 * Purges formDataSnapshot and generated biodata files for orders
 * whose retentionExpiresAt has passed and status is 'delivered'.
 * Payment records (amount, orderId, razorpayPaymentId) are NEVER deleted.
 * Run via node-cron in server/index.js daily at 2 AM.
 */

import fs from 'fs'
import Order from '../models/Order.js'

export async function runCleanup() {
  try {
    const expired = await Order.find({
      biodataDeleted: false,
      retentionExpiresAt: { $lte: new Date() },
      status: 'delivered',
    })

    let cleaned = 0
    for (const order of expired) {
      // Delete physical files
      deleteFile(order.biodataJpgPath)
      deleteFile(order.biodataPdfPath)
      deleteFile(order.screenshotPath)

      // Null out personal data fields
      order.formDataSnapshot  = null
      order.biodataJpgPath    = null
      order.biodataPdfPath    = null
      order.biodataJpgUrl     = null
      order.biodataPdfUrl     = null
      order.screenshotPath    = null
      order.screenshotUrl     = null
      order.biodataDeleted    = true
      await order.save()
      cleaned++
    }

    console.log(`[CLEANUP] Done — ${cleaned} order(s) purged.`)
    return cleaned
  } catch (err) {
    console.error('[CLEANUP] Error:', err.message)
  }
}

function deleteFile(filePath) {
  if (!filePath) return
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
  } catch { /* ignore */ }
}

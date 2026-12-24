import Referral from '../models/Referral.js'
import Settings from '../models/Settings.js'

/**
 * Get or create a unique referral code for a customer based on their name & mobile number.
 */
export async function getOrCreateReferralForCustomer(customerName, customerPhone, customerEmail, settings) {
  try {
    const rawName = String(customerName || '').trim()
    const rawPhone = String(customerPhone || '').trim()
    const phoneDigits = rawPhone.replace(/\D/g, '')
    const cleanEmail = String(customerEmail || '').trim().toLowerCase()

    if (!phoneDigits && !cleanEmail && !rawName) return null

    // Search by phone digits (last 10 digits) or email
    const orConditions = []
    if (phoneDigits.length >= 10) {
      const last10 = phoneDigits.slice(-10)
      orConditions.push({ ownerPhone: { $regex: new RegExp(`${last10}$`) } })
    } else if (phoneDigits.length > 0) {
      orConditions.push({ ownerPhone: rawPhone })
    }
    if (cleanEmail) {
      orConditions.push({ ownerEmail: cleanEmail })
    }

    let ref = null
    if (orConditions.length > 0) {
      ref = await Referral.findOne({ $or: orConditions })
    }

    // If an existing referral was found, verify if it matches this person's name
    // (In local testing, users may use the same test phone with different names)
    const cleanFirstName = rawName.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4)
    if (ref && cleanFirstName && !ref.code.startsWith(cleanFirstName)) {
      // Different person/name -> Create a new distinct referral account
      ref = null
    }

    if (!ref) {
      const code = await Referral.generateCode(rawName || 'Customer', rawPhone)
      ref = await Referral.create({
        ownerName: rawName || 'Valued Customer',
        ownerPhone: rawPhone || '',
        ownerEmail: cleanEmail || '',
        code,
      })
      console.log(`[Referral] Created new code ${code} for "${rawName}" (${rawPhone})`)
    }
    return ref
  } catch (err) {
    console.error('Auto referral code creation error:', err.message)
    return null
  }
}

/**
 * Record a new order placed with a referral code.
 * The reward is marked as 'pending' clearance until the order is delivered.
 */
export async function recordPendingReferralOrder(referralCode, order, settings) {
  if (!referralCode || !order) return
  try {
    const cleanCode = String(referralCode).trim().toUpperCase()
    const ref = await Referral.findOne({ code: cleanCode })
    if (!ref) {
      console.warn(`[Referral] Code "${cleanCode}" not found to record referral order.`)
      return
    }

    const orderIdStr = order._id.toString()
    const alreadyExists = (ref.redeemedOrders || []).some(item => {
      const id = item.orderId || item._id || item
      return id && id.toString() === orderIdStr
    })

    if (!alreadyExists) {
      const reward = settings?.referralAmount || 50
      const orderNum = order.orderId || `JM-${orderIdStr.slice(-6).toUpperCase()}`
      ref.redeemedOrders.push({
        orderId: order._id,
        orderNumber: orderNum,
        customerName: order.customerName || 'Friend',
        rewardAmount: reward,
        status: 'pending', // PENDING CLEARANCE - Not credited to withdrawable balance until delivered!
        createdAt: new Date(),
      })
      await ref.save()
      console.log(`[Referral Recorded] Code ${cleanCode} has ₹${reward} pending clearance for Order ${orderNum}`)
    }
  } catch (err) {
    console.error('Record pending referral error:', err.message)
  }
}

/**
 * Credit referral earnings when an order is marked as 'delivered'.
 */
export async function creditDeliveredReferralOrder(orderId, settings) {
  if (!orderId) return
  try {
    const orderIdStr = orderId.toString()
    // Find any referral document containing this order in pending status
    const ref = await Referral.findOne({ 'redeemedOrders.orderId': orderId })
    if (!ref) return

    let newlyCredited = 0
    ref.redeemedOrders.forEach(item => {
      if (item.orderId && item.orderId.toString() === orderIdStr && item.status === 'pending') {
        item.status = 'credited'
        item.creditedAt = new Date()
        newlyCredited += item.rewardAmount || settings?.referralAmount || 50
      }
    })

    if (newlyCredited > 0) {
      ref.totalEarned = (ref.totalEarned || 0) + newlyCredited
      ref.pendingAmount = (ref.pendingAmount || 0) + newlyCredited
      await ref.save()
      console.log(`[Referral Balance Credited on Delivery] +₹${newlyCredited} added to code ${ref.code}. Available balance: ₹${ref.pendingAmount}`)
    }
  } catch (err) {
    console.error('Credit referral on delivery error:', err.message)
  }
}

/**
 * Cancel a pending referral order if the order is rejected.
 */
export async function cancelReferralOrder(orderId) {
  if (!orderId) return
  try {
    const orderIdStr = orderId.toString()
    const ref = await Referral.findOne({ 'redeemedOrders.orderId': orderId })
    if (!ref) return

    ref.redeemedOrders.forEach(item => {
      if (item.orderId && item.orderId.toString() === orderIdStr && item.status === 'pending') {
        item.status = 'cancelled'
      }
    })
    await ref.save()
    console.log(`[Referral Cancelled] Order ${orderIdStr} referral reward was cancelled.`)
  } catch (err) {
    console.error('Cancel referral error:', err.message)
  }
}

import crypto from 'crypto'
import mongoose from 'mongoose'
import { signFileUrl } from '../utils/fileLinks.js'

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    unique: true,
    default: () => `JM-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
  },

  // Customer info
  // Proves that a visitor is the person who placed the order
  accessKey: { type: String, default: () => crypto.randomBytes(24).toString('hex') },

  customerName:  { type: String, required: true, trim: true },
  customerEmail: { type: String, trim: true, lowercase: true },
  customerPhone: { type: String, required: true, trim: true },

  // Full form data snapshot — deleted after retentionExpiresAt
  formDataSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },

  // Template
  templateId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Template' },
  templateName: { type: String },

  // Custom layout specific to this customer's order (overrides template defaults)
  customLayout: { type: mongoose.Schema.Types.Mixed, default: {} },

  // Payment
  paymentMode:   { type: String, enum: ['razorpay', 'manual', 'test'], required: true },
  paymentStatus: { type: String, enum: ['pending', 'verified', 'failed'], default: 'pending' },
  amount:        { type: Number, required: true },
  currency:      { type: String, default: 'INR' },

  // Razorpay
  razorpayOrderId:   { type: String },
  razorpayPaymentId: { type: String },
  razorpaySignature: { type: String },

  // Manual payment
  screenshotPath: { type: String },
  screenshotUrl:  { type: String },

  // Discounts
  couponCode:           { type: String },
  couponDiscount:       { type: Number, default: 0 },
  referralCode:         { type: String }, // Referral code applied to this order (from referrer)
  referralDiscount:     { type: Number, default: 0 },
  customerReferralCode: { type: String }, // This customer's own referral code to share

  // Output format
  format: { type: String, enum: ['pdf', 'jpg', 'both'], default: 'both' },

  // Generated biodata files
  biodataPdfPath: { type: String, default: null },
  biodataJpgPath: { type: String, default: null },
  biodataPdfUrl:  { type: String, default: null },
  biodataJpgUrl:  { type: String, default: null },

  // Order lifecycle
  status: {
    type: String,
    enum: ['pending', 'processing', 'delivered', 'rejected'],
    default: 'pending',
  },
  adminNotes:      { type: String },
  deliveredAt:     { type: Date },
  rejectedAt:      { type: Date },
  deliveryEmail:   { type: String },
  deliverySentAt:  { type: Date },

  // Data retention — formDataSnapshot & files purged after this
  retentionExpiresAt: { type: Date },
  biodataDeleted:     { type: Boolean, default: false },

}, { timestamps: true })

// Auto-set retentionExpiresAt from Settings on creation
// Every response carries signed file links and never the order's secret
const forResponse = (_doc, ret) => {
  for (const field of ['biodataJpgUrl', 'biodataPdfUrl', 'screenshotUrl']) {
    if (ret[field]) ret[field] = signFileUrl(ret[field])
  }
  delete ret.accessKey
  return ret
}
orderSchema.set('toJSON', { transform: forResponse })
orderSchema.set('toObject', { transform: forResponse })

orderSchema.pre('save', async function () {
  if (this.isNew && !this.retentionExpiresAt) {
    try {
      const Settings = (await import('./Settings.js')).default
      const settings = await Settings.getSettings()
      const days = settings?.dataRetentionDays || 30
      const exp = new Date()
      exp.setDate(exp.getDate() + days)
      this.retentionExpiresAt = exp
    } catch {
      const exp = new Date()
      exp.setDate(exp.getDate() + 30)
      this.retentionExpiresAt = exp
    }
  }
})

export default mongoose.model('Order', orderSchema)

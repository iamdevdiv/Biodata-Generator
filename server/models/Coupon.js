import mongoose from 'mongoose'

const couponSchema = new mongoose.Schema({
  code:          { type: String, required: true, unique: true, uppercase: true, trim: true },
  discountType:  { type: String, enum: ['flat', 'percent'], required: true },
  discountValue: { type: Number, required: true },
  maxUses:       { type: Number, default: null },   // null = unlimited
  usedCount:     { type: Number, default: 0 },
  minOrderAmount:{ type: Number, default: 0 },
  expiresAt:     { type: Date, default: null },
  isActive:      { type: Boolean, default: true },
  description:   { type: String },
}, { timestamps: true })

couponSchema.methods.isValid = function (orderAmount = 0) {
  if (!this.isActive) return { valid: false, reason: 'Coupon is inactive' }
  if (this.expiresAt && new Date() > this.expiresAt) return { valid: false, reason: 'Coupon has expired' }
  if (this.maxUses !== null && this.usedCount >= this.maxUses) return { valid: false, reason: 'Coupon usage limit reached' }
  if (orderAmount < this.minOrderAmount) return { valid: false, reason: `Minimum order amount ₹${this.minOrderAmount} required` }
  return { valid: true }
}

couponSchema.methods.computeDiscount = function (amount) {
  if (this.discountType === 'percent') {
    return Math.min(Math.round((this.discountValue / 100) * amount), amount)
  }
  return Math.min(this.discountValue, amount)
}

export default mongoose.model('Coupon', couponSchema)

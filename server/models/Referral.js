import mongoose from 'mongoose'

const payoutSchema = new mongoose.Schema({
  amount:     { type: Number, required: true },
  upiId:      { type: String, required: true },
  utrNumber:  { type: String, default: '' },
  status:     { type: String, enum: ['pending', 'processing', 'paid', 'rejected', 'failed'], default: 'pending' },
  requestedAt:{ type: Date, default: Date.now },
  processedAt:{ type: Date },
  processedBy:{ type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes:      { type: String, default: '' },
}, { _id: false })

const redeemedOrderSchema = new mongoose.Schema({
  orderId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  orderNumber:  { type: String },
  customerName: { type: String },
  rewardAmount: { type: Number, default: 50 },
  status:       { type: String, enum: ['pending', 'credited', 'cancelled'], default: 'pending' },
  createdAt:    { type: Date, default: Date.now },
  creditedAt:   { type: Date },
}, { _id: false })

const referralSchema = new mongoose.Schema({
  // Owner of this referral code (identified by phone + email)
  ownerName:  { type: String, required: true },
  ownerPhone: { type: String, required: true },
  ownerEmail: { type: String, lowercase: true },

  // Referral code (e.g. "SAND8921")
  code: { type: String, required: true, unique: true, uppercase: true },

  // Orders placed using this code (tracks pending delivery vs credited)
  redeemedOrders: [redeemedOrderSchema],

  // Earnings
  totalEarned:  { type: Number, default: 0 },  // cumulative ₹ earned from delivered orders
  pendingAmount:{ type: Number, default: 0 },  // available balance eligible for UPI payout
  paidAmount:   { type: Number, default: 0 },  // already paid out via UPI

  // Payout requests history
  payouts: [payoutSchema],

}, { timestamps: true })

// Generate a referral code from a customer's name + last 4 digits of phone (e.g. "Rahul", "9876548921" → "RAHU8921")
referralSchema.statics.generateCode = async function (name, phone = '') {
  const cleanName = (name || 'USER').replace(/[^a-zA-Z]/g, '').toUpperCase()
  const base = (cleanName.length >= 4 ? cleanName.substring(0, 4) : cleanName.padEnd(4, 'X')) || 'JODI'
  
  // Extract last 4 digits of phone number
  const digits = String(phone || '').replace(/\D/g, '')
  const phoneSuffix = digits.length >= 4 ? digits.slice(-4) : (digits ? digits.padEnd(4, '0') : '9999')

  let code = `${base}${phoneSuffix}`
  let suffix = 1
  while (await this.findOne({ code })) {
    code = `${base}${phoneSuffix}${suffix++}`
  }
  return code
}

export default mongoose.model('Referral', referralSchema)

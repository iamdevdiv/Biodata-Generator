import mongoose from 'mongoose'

const settingsSchema = new mongoose.Schema({
  _singleton: { type: String, default: 'global', unique: true },

  // Payment
  paymentMode:       { type: String, enum: ['razorpay', 'manual', 'both'], default: 'both' },
  razorpayEnabled:   { type: Boolean, default: true },
  manualEnabled:     { type: Boolean, default: true },
  manualUpiId:       { type: String, default: '' },
  manualUpiQrPath:   { type: String, default: '' },
  manualUpiQrUrl:    { type: String, default: '' },
  manualPayeeName:   { type: String, default: 'JodiMaker' },

  // Referral
  referralEnabled:   { type: Boolean, default: true },
  referralAmount:    { type: Number, default: 50 },   // ₹ per successful referral

  // Data retention
  dataRetentionDays: { type: Number, default: 30 },

  // Site info
  siteTitle:      { type: String, default: 'JodiMaker' },
  supportEmail:   { type: String, default: '' },
  supportPhone:   { type: String, default: '' },
  supportWhatsApp:{ type: String, default: '' },

  // Biodata Delivery / SMTP Config
  smtpHost:          { type: String, default: '' },
  smtpPort:          { type: Number, default: 465 },
  smtpSecure:        { type: Boolean, default: true },
  smtpUser:          { type: String, default: '' },
  smtpPass:          { type: String, default: '' },
  smtpFromName:      { type: String, default: 'JodiMaker' },
  smtpFromEmail:     { type: String, default: '' },
  emailSubject:      { type: String, default: 'Your JodiMaker Biodata is Ready — Order {{orderId}}' },
  emailBody:         { type: String, default: '' },
  autoSendRazorpayEmail: { type: Boolean, default: false },

  // Tawk.to Live Chat Support
  tawkEnabled:       { type: Boolean, default: true },
  tawkPropertyId:    { type: String, default: '' },
  tawkWidgetId:      { type: String, default: '' },

}, { timestamps: true })

// Helper: always get or create the singleton settings doc
settingsSchema.statics.getSettings = async function () {
  let doc = await this.findOne({ _singleton: 'global' })
  if (!doc) doc = await this.create({ _singleton: 'global' })
  return doc
}

export default mongoose.model('Settings', settingsSchema)

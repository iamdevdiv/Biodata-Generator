import mongoose from 'mongoose'

let isConnected = false

export default async function connectDB() {
  if (isConnected) return
  try {
    const isProduction = process.env.NODE_ENV === 'production'
    const mongoUri = isProduction
      ? (process.env.MONGODB_URI_PROD || process.env.MONGODB_URI)
      : (process.env.MONGODB_URI || process.env.MONGODB_URI_PROD)

    if (!mongoUri) {
      throw new Error(`MongoDB URI not found for NODE_ENV=${process.env.NODE_ENV || 'development'}. Please set MONGODB_URI or MONGODB_URI_PROD.`)
    }

    const conn = await mongoose.connect(mongoUri, { dbName: 'jodimaker' })
    isConnected = true
    console.log(`✅ MongoDB [${isProduction ? 'PRODUCTION' : 'DEVELOPMENT'}]: ${conn.connection.host}`)
  } catch (err) {
    console.error('❌ MongoDB failed:', err.message)
    process.exit(1)
  }
}

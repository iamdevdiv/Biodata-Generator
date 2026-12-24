import mongoose from 'mongoose'
import dotenv from 'dotenv'

dotenv.config()

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/jodimaker'

async function clearData() {
  try {
    console.log(`Connecting to MongoDB at ${uri}...`)
    await mongoose.connect(uri)

    const db = mongoose.connection.db

    const ordersCol = db.collection('orders')
    const referralsCol = db.collection('referrals')

    const ordersCount = await ordersCol.countDocuments()
    const referralsCount = await referralsCol.countDocuments()

    console.log(`Found ${ordersCount} orders and ${referralsCount} referrals.`)

    const delOrders = await ordersCol.deleteMany({})
    const delReferrals = await referralsCol.deleteMany({})

    console.log(`✅ Deleted ${delOrders.deletedCount} orders.`)
    console.log(`✅ Deleted ${delReferrals.deletedCount} referrals.`)
    console.log('🎉 Local database is completely clean and ready for fresh testing!')

    await mongoose.disconnect()
    process.exit(0)
  } catch (err) {
    console.error('❌ Error clearing database:', err)
    process.exit(1)
  }
}

clearData()

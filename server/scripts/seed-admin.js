/**
 * Seed script — creates the first Super Admin user.
 * Run once: node server/scripts/seed-admin.js
 */

import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import path from 'path'
import mongoose from 'mongoose'

dotenv.config({ path: path.join(path.dirname(fileURLToPath(import.meta.url)), '../../.env') })

const { default: User } = await import('../models/User.js')
const { default: Settings } = await import('../models/Settings.js')

const isProduction = process.env.NODE_ENV === 'production'
const mongoUri = isProduction
  ? (process.env.MONGODB_URI_PROD || process.env.MONGODB_URI)
  : (process.env.MONGODB_URI || process.env.MONGODB_URI_PROD)

await mongoose.connect(mongoUri, { dbName: 'jodimaker' })

// Create super admin
const email = process.env.ADMIN_EMAIL
const password = process.env.ADMIN_PASSWORD
if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before seeding an administrator.')
  await mongoose.disconnect()
  process.exit(1)
}
const exists = await User.findOne({ email })

if (exists) {
  exists.isActive = true
  exists.role = 'superadmin'
  await exists.save()
  console.log('✅ Super admin re-enabled and active:', email)
} else {
  await User.create({
    name: 'Super Admin',
    email,
    password,
    role: 'superadmin',
    isActive: true,
  })
  console.log('✅ Super admin created:')
  console.log('   Email   :', email)
  console.log('   Password: [set from ADMIN_PASSWORD]')
}

// Init settings
await Settings.getSettings()
console.log('✅ Settings initialized')

await mongoose.disconnect()
process.exit(0)

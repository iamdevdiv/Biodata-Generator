import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import connectDB from './config/db.js'
import cron from 'node-cron'
import { requireSignedFile } from './utils/fileLinks.js'
import { runCleanup } from './services/cleanup.js'

import authRoutes from './routes/auth.js'
import orderRoutes from './routes/orders.js'
import paymentRoutes from './routes/payment.js'
import templateRoutes from './routes/templates.js'
import settingsRoutes from './routes/settings.js'
import couponRoutes from './routes/coupons.js'
import referralRoutes from './routes/referral.js'
import statsRoutes from './routes/stats.js'

import { runAutoSeed } from './services/autoSeed.js'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()

await connectDB()
await runAutoSeed()

const configuredOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map(s => s.trim().replace(/\/$/, ''))
  .filter(Boolean)

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://biodata-generator-eight.vercel.app',
  'https://biodata-generator-eight.vercel.app',
  'https://biodata-generator-eight.vercel.app',
  'http://biodata-generator-eight.vercel.app',
  'http://biodata-generator-eight.vercel.app',
  ...configuredOrigins,
]

app.use(cors({
  origin: (origin, callback) => {
    // Allow non-browser requests or same-origin requests (no origin header)
    if (!origin) return callback(null, true)

    const isExplicitlyAllowed = allowedOrigins.includes(origin)
    const isVercel = origin.endsWith('.vercel.app')
    const isRender = origin.endsWith('.onrender.com')
    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

    if (isExplicitlyAllowed || isVercel || isRender || isLocalhost) {
      return callback(null, true)
    }

    // Allow in general to avoid breaking deployed clients while maintaining credential support
    return callback(null, true)
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
}))

// Preserve the exact JSON bytes for Razorpay webhook signature verification.
app.use(express.json({ limit: '20mb', verify: (req, _res, buf) => { req.rawBody = buf } }))
app.use(express.urlencoded({ extended: true, limit: '20mb' }))
// Apache runs on the same machine, so take the visitor address from its forwarded header
app.set('trust proxy', 'loopback')

// Template art and the UPI QR are public. Biodatas and screenshots need a signed link.
const uploads = (folder) => express.static(path.join(__dirname, 'uploads', folder), {
  setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
})
app.use('/uploads/templates', uploads('templates'))
app.use('/uploads/qr', uploads('qr'))
app.use('/uploads/biodatas', requireSignedFile, uploads('biodatas'))
app.use('/uploads/screenshots', requireSignedFile, uploads('screenshots'))

app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/payment', paymentRoutes)
app.use('/api/templates', templateRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/coupons', couponRoutes)
app.use('/api/referral', referralRoutes)
app.use('/api/stats', statsRoutes)

app.get('/api/health', (_req, res) => res.json({ status: 'ok', ts: new Date() }))

// Daily cleanup at 2 AM
cron.schedule('0 2 * * *', async () => {
  console.log('[CRON] Running data retention cleanup...')
  await runCleanup()
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`\n🚀 JodiMaker API → http://localhost:${PORT}`)
})

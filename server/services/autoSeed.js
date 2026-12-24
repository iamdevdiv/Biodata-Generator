import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import User from '../models/User.js'
import Template from '../models/Template.js'
import Settings from '../models/Settings.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.join(__dirname, '..')

const defaultFieldLayout = {
  godName: { top: 3.5, left: 10, width: 80, fontSize: 0.85, color: '#C8A951', align: 'center', bold: true },
  godIcon: { top: 7.5, left: 45, width: 10, height: 6.5 },
  photo: { top: 7.5, left: 68, width: 24, height: 18 },
  name: { top: 15.5, left: 10, width: 80, fontSize: 1.25, color: '#C8A951', align: 'center', bold: true },
  fields: { top: 22, left: 7, width: 86, lineH: 2.8, labelColor: '#C8A951', valueColor: '#F1EFE7', fontSize: 0.72 }
}

const STARTER_TEMPLATES = [
  { sourceId: 'template-1', name: 'Royal Maroon', filename: 'bio-data-format-for-marriage-purpose.png', isPremium: false, price: 0 },
  { sourceId: 'template-2', name: 'Navy Elegance', filename: 'bio-data-format.png', isPremium: false, price: 0 },
  { sourceId: 'template-3', name: 'Golden Heritage', filename: 'biodata-maker.png', isPremium: true, price: 99 },
  { sourceId: 'template-4', name: 'Floral Cream', filename: 'marriage-biodata-format-in-word.png', isPremium: false, price: 0 },
  { sourceId: 'template-5', name: 'Mandala Bloom', filename: 'marriage-biodata-maker.png', isPremium: true, price: 149 },
]

export async function runAutoSeed() {
  try {
    // 1. Ensure upload directories exist
    const templatesDir = path.join(serverRoot, 'uploads/templates')
    const biodatasDir = path.join(serverRoot, 'uploads/biodatas')
    fs.mkdirSync(templatesDir, { recursive: true })
    fs.mkdirSync(biodatasDir, { recursive: true })

    // 2. Ensure Settings initialized
    await Settings.getSettings()

    // 3. Ensure Super Admin created if configured
    const adminEmail = process.env.ADMIN_EMAIL
    const adminPassword = process.env.ADMIN_PASSWORD
    if (adminEmail && adminPassword) {
      const adminExists = await User.findOne({ email: adminEmail.toLowerCase().trim() })
      if (!adminExists) {
        await User.create({
          name: 'Super Administrator',
          email: adminEmail.toLowerCase().trim(),
          password: adminPassword,
          role: 'superadmin',
          isActive: true,
        })
        console.log(`✨ Auto-seeded super admin user: ${adminEmail}`)
      }
    }

    // 4. Ensure Starter Templates seeded
    const baseUrl = process.env.SERVER_URL || 'http://localhost:3001'
    for (const t of STARTER_TEMPLATES) {
      const exists = await Template.findOne({ sourceId: t.sourceId })
      if (!exists) {
        const sourcePath = path.join(serverRoot, '../src/templates', t.filename)
        const targetPath = path.join(templatesDir, `starter-${t.filename}`)

        let width = 1240
        let height = 1754

        if (fs.existsSync(sourcePath)) {
          fs.copyFileSync(sourcePath, targetPath)
          try {
            const { default: sharp } = await import('sharp')
            const meta = await sharp(targetPath).metadata()
            if (meta.width) width = meta.width
            if (meta.height) height = meta.height
          } catch { /* sharp fallback */ }
        }

        await Template.create({
          sourceId: t.sourceId,
          name: t.name,
          filePath: targetPath,
          fileUrl: `${baseUrl}/uploads/templates/starter-${t.filename}`,
          thumbnail: `${baseUrl}/uploads/templates/starter-${t.filename}`,
          isPremium: t.isPremium,
          price: t.price,
          width,
          height,
          fieldLayout: defaultFieldLayout,
          isEnabled: true,
        })
        console.log(`✨ Auto-seeded template: ${t.name}`)
      }
    }
  } catch (err) {
    console.warn('⚠️ Auto-seed note:', err.message)
  }
}

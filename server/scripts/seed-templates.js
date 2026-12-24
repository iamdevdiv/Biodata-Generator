/**
 * One-time starter-template migration.
 * Copies the supplied template backgrounds into the server upload directory and
 * creates database records that match the public site's template IDs.
 */
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'
import mongoose from 'mongoose'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(scriptDir, '../../.env') })
const { default: Template } = await import('../models/Template.js')

const templates = [
  ['template-1', 'Royal Maroon', 'bio-data-format-for-marriage-purpose.png', false, 0],
  ['template-2', 'Navy Elegance', 'bio-data-format.png', false, 0],
  ['template-3', 'Golden Heritage', 'biodata-maker.png', true, 99],
  ['template-4', 'Floral Cream', 'marriage-biodata-format-in-word.png', false, 0],
  ['template-5', 'Mandala Bloom', 'marriage-biodata-maker.png', true, 149],
]

const isProduction = process.env.NODE_ENV === 'production'
const mongoUri = isProduction
  ? (process.env.MONGODB_URI_PROD || process.env.MONGODB_URI)
  : (process.env.MONGODB_URI || process.env.MONGODB_URI_PROD)

await mongoose.connect(mongoUri, { dbName: 'jodimaker' })
const outputDir = path.join(scriptDir, '../uploads/templates')
fs.mkdirSync(outputDir, { recursive: true })
for (const [sourceId, name, filename, isPremium, price] of templates) {
  if (await Template.exists({ sourceId })) continue
  const source = path.join(scriptDir, '../../src/templates', filename)
  const destination = path.join(outputDir, `starter-${filename}`)
  fs.copyFileSync(source, destination)
  const { default: sharp } = await import('sharp')
  const meta = await sharp(destination).metadata()
  await Template.create({ sourceId, name, filePath: destination, fileUrl: `${process.env.SERVER_URL || 'http://localhost:3001'}/uploads/templates/starter-${filename}`, thumbnail: `${process.env.SERVER_URL || 'http://localhost:3001'}/uploads/templates/starter-${filename}`, isPremium, price, width: meta.width, height: meta.height })
  console.log(`Added ${name}`)
}
await mongoose.disconnect()

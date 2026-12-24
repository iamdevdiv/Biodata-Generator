import express from 'express'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import Template from '../models/Template.js'
import Order from '../models/Order.js'
import { requireAuth } from '../middleware/auth.js'
import { requireSuperAdmin } from '../middleware/superadmin.js'
import { uploadTemplate } from '../middleware/upload.js'
import sharp from 'sharp'

const router = express.Router()
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const BASE_URL = process.env.SERVER_URL || 'http://localhost:3001'

function normalizeTemplateOutput(t) {
  if (!t) return t
  const cleanUrl = (url) => {
    if (!url || typeof url !== 'string') return ''
    return url.replace(/^https?:\/\/[^/]+/, '')
  }
  return {
    ...t,
    fileUrl: cleanUrl(t.fileUrl || t.thumbnail),
    thumbnail: cleanUrl(t.thumbnail || t.fileUrl),
  }
}

// Helper to compute sales counts
async function attachSalesCounts(templates) {
  try {
    const counts = await Order.aggregate([
      {
        $group: {
          _id: { $ifNull: ['$templateId', '$templateName'] },
          salesCount: { $sum: 1 },
        },
      },
    ])
    const countMap = {}
    counts.forEach(c => {
      if (c._id) countMap[c._id.toString()] = c.salesCount
    })
    return templates.map(t => {
      const normalized = normalizeTemplateOutput(t)
      return {
        ...normalized,
        salesCount: (t._id && countMap[t._id.toString()])
          || (t.name && countMap[t.name])
          || (t.sourceId && countMap[t.sourceId])
          || 0,
      }
    })
  } catch {
    return templates.map(normalizeTemplateOutput)
  }
}

// GET /api/templates — public list (enabled only, includes fieldLayout & pricing)
router.get('/', async (req, res) => {
  try {
    const templates = await Template.find({ isEnabled: true })
      .select('-filePath')
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean()
    const templatesWithSales = await attachSalesCounts(templates)
    res.json({ templates: templatesWithSales })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/templates/admin — all templates (admin)
router.get('/admin', requireAuth, async (req, res) => {
  try {
    const templates = await Template.find({}).sort({ sortOrder: 1, createdAt: -1 }).lean()
    const templatesWithSales = await attachSalesCounts(templates)
    res.json({ templates: templatesWithSales })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/templates/:id/render — secure stream for canvas rendering (no static img URLs)
router.get('/:id/render', async (req, res) => {
  try {
    const isObjectId = /^[a-f\d]{24}$/i.test(req.params.id)
    const template = await Template.findOne(
      isObjectId ? { _id: req.params.id } : { sourceId: req.params.id }
    )

    if (!template) return res.status(404).json({ error: 'Template not found' })

    let targetFile = template.filePath
    if (!targetFile || !fs.existsSync(targetFile)) {
      const filename = path.basename(template.fileUrl || template.thumbnail || '')
      const possible1 = path.join(__dirname, '../uploads/templates', filename)
      const possible2 = path.join(__dirname, '../../src/templates', filename)
      if (fs.existsSync(possible1)) targetFile = possible1
      else if (fs.existsSync(possible2)) targetFile = possible2
    }

    if (!targetFile || !fs.existsSync(targetFile)) {
      return res.status(404).json({ error: 'Template file missing' })
    }

    res.setHeader('Content-Type', 'application/octet-stream')
    res.setHeader('Cache-Control', 'public, max-age=86400')
    const buffer = fs.readFileSync(targetFile)
    res.send(buffer)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// GET /api/templates/:id — lookup by MongoDB _id or sourceId
router.get('/:id', async (req, res) => {
  try {
    const isObjectId = /^[a-f\d]{24}$/i.test(req.params.id)
    const template = await Template.findOne(
      isObjectId ? { _id: req.params.id } : { sourceId: req.params.id }
    ).select('-filePath')

    if (!template) return res.status(404).json({ error: 'Template not found' })
    res.json({ template: normalizeTemplateOutput(template.toObject ? template.toObject() : template) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /api/templates — upload new template (superadmin)
router.post('/', requireAuth, requireSuperAdmin, uploadTemplate.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Template image required' })

    const fileUrl = `/uploads/templates/${req.file.filename}`
    const meta = await sharp(req.file.path).metadata()

    const template = await Template.create({
      name: req.body.name || 'Untitled Template',
      description: req.body.description,
      filePath: req.file.path,
      fileUrl,
      thumbnail: fileUrl,
      isPremium: req.body.isPremium === 'true',
      price: Number(req.body.price) || 0,
      tags: req.body.tags ? req.body.tags.split(',').map(t => t.trim()) : [],
      width: meta.width,
      height: meta.height,
    })

    res.status(201).json({ template: normalizeTemplateOutput(template.toObject()) })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/templates/:id — update template config (superadmin for pricing/margins, admin for others)
router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const isSuperAdmin = req.user.role === 'superadmin'
    const { name, description, isEnabled, sortOrder, isPremium, price, tags, margins, fieldLayout } = req.body

    const update = {}
    if (name !== undefined) update.name = name
    if (description !== undefined) update.description = description
    if (isEnabled !== undefined) update.isEnabled = isEnabled
    if (sortOrder !== undefined) update.sortOrder = sortOrder

    if (fieldLayout !== undefined) update.fieldLayout = fieldLayout
    if (margins !== undefined) update.margins = margins

    // Pricing & tags — superadmin only
    if (isSuperAdmin) {
      if (isPremium !== undefined) update.isPremium = isPremium
      if (price !== undefined) update.price = Number(price)
      if (tags !== undefined) update.tags = tags
    }

    const isObjectId = /^[a-f\d]{24}$/i.test(req.params.id)
    const query = isObjectId ? { _id: req.params.id } : { sourceId: req.params.id }

    const template = await Template.findOneAndUpdate(query, update, { returnDocument: 'after' })
    if (!template) return res.status(404).json({ error: 'Template not found' })
    res.json({ template })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE /api/templates/:id (superadmin)
router.delete('/:id', requireAuth, requireSuperAdmin, async (req, res) => {
  try {
    const isObjectId = /^[a-f\d]{24}$/i.test(req.params.id)
    const query = isObjectId ? { _id: req.params.id } : { sourceId: req.params.id }
    
    const template = await Template.findOne(query)
    if (!template) return res.status(404).json({ error: 'Template not found' })

    // Check if any customer order exists using this template
    const orderQuery = [
      { templateId: template._id },
      { 'formDataSnapshot.selectedTemplateId': template._id.toString() },
    ]
    if (template.sourceId) {
      orderQuery.push({ templateId: template.sourceId })
      orderQuery.push({ 'formDataSnapshot.selectedTemplateId': template.sourceId })
    }
    if (template.name) {
      orderQuery.push({ templateName: template.name })
    }
    if (template.id) {
      orderQuery.push({ 'formDataSnapshot.selectedTemplateId': template.id })
    }

    const orderExists = await Order.findOne({ $or: orderQuery })
    if (orderExists) {
      return res.status(400).json({
        error: `Cannot delete template "${template.name}". There are existing customer orders associated with this template. You can disable the template instead.`,
      })
    }

    await Template.findByIdAndDelete(template._id)
    res.json({ message: 'Template deleted successfully' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

export default router

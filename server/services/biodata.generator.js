/**
 * High-Fidelity Biodata Generator Service
 * Uses Sharp for multi-layer compositing (Template Background + God Icon + Photo + SVG Typography)
 * and PDFKit for crisp A4 PDF output.
 * Fully synchronized with the Live Layout Editor and Preview coordinate & typography system.
 */

import sharp from 'sharp'
import PDFDocument from 'pdfkit'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadedImage = (value) => {
  const match = typeof value === 'string' && value.match(/^data:image\/(?:png|jpe?g|webp);base64,(.+)$/s)
  return match ? Buffer.from(match[1], 'base64') : null
}

const OUTPUT_DIR = path.join(__dirname, '..', 'uploads', 'biodatas')
const BASE_URL = process.env.SERVER_URL || 'http://localhost:3001'

fs.mkdirSync(OUTPUT_DIR, { recursive: true })

const defaultLayout = {
  godName: { top: 3.5, left: 10, width: 80, fontSize: 0.85, color: '#C8A951', align: 'center', bold: true },
  godIcon: { top: 7.5, left: 45, width: 10, height: 6.5 },
  photo:   { top: 7.5, left: 68, width: 24, height: 18 },
  name:    { top: 15.5, left: 10, width: 80, fontSize: 1.25, color: '#C8A951', align: 'center', bold: true },
  fields:  { top: 22, left: 7, width: 86, lineH: 2.8, labelColor: '#C8A951', valueColor: '#F1EFE7', fontSize: 0.72 },
}

function resolveLayout(rawLayout) {
  const r = rawLayout || {}
  return {
    godName: { ...defaultLayout.godName, ...(r.godName || {}) },
    godIcon: { ...defaultLayout.godIcon, ...(r.godIcon || {}) },
    photo:   { ...defaultLayout.photo,   ...(r.photo || {}) },
    name:    { ...defaultLayout.name,    ...(r.name || {}) },
    fields:  { ...defaultLayout.fields,  ...(r.fields || {}) },
  }
}

/**
 * Load and resize Deity / God Icon to exact layout dimensions with transparent background.
 */
async function loadGodIconBuffer(iconPath, targetW, targetH) {
  if (!iconPath) return null
  try {
    let input = uploadedImage(iconPath)
    if (!input && typeof iconPath === 'string') {
      // Only a file inside an icon folder, chosen by name
      const name = path.basename(iconPath)
      input = ['public', 'dist']
        .map(folder => path.join(__dirname, '..', '..', folder, 'god-icons', name))
        .find(p => fs.existsSync(p) && fs.statSync(p).isFile()) || null
    }

    if (!input) return null

    const w = Math.max(10, Math.round(targetW))
    const h = Math.max(10, Math.round(targetH))

    return await sharp(input)
      .resize({
        width: w,
        height: h,
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer()
  } catch (err) {
    console.warn('⚠️ Could not process god icon in biodata generator:', err.message)
    return null
  }
}

/**
 * Load, crop and round-corner candidate profile photo.
 */
async function loadPhotoBuffer(photoPath, targetW, targetH, borderRadius = 6) {
  if (!photoPath) return null
  try {
    // A photo is only ever the picture the customer uploaded, never a path on the server
    const input = uploadedImage(photoPath)

    if (!input) return null

    const w = Math.max(20, Math.round(targetW))
    const h = Math.max(20, Math.round(targetH))

    const radiusPct = Math.max(0, Math.min(50, Number(borderRadius ?? 6)))
    const rx = Math.round((radiusPct / 100) * w)
    const ry = Math.round((radiusPct / 100) * h)

    const roundedCornerSvg = Buffer.from(
      `<svg width="${w}" height="${h}"><rect x="0" y="0" width="${w}" height="${h}" rx="${rx}" ry="${ry}" fill="#fff"/></svg>`
    )

    return await sharp(input)
      .resize({
        width: w,
        height: h,
        fit: 'cover',
        position: 'center',
      })
      .composite([{ input: roundedCornerSvg, blend: 'dest-in' }])
      .png()
      .toBuffer()
  } catch (err) {
    console.warn('⚠️ Could not process photo in biodata generator:', err.message)
    return null
  }
}

/**
 * Extract and group form data into structured sections with formatted labels.
 */
function extractBiodataData(formData) {
  const d = formData || {}
  const dobStr = d.dob || [d.dobDay, d.dobMonth, d.dobYear].filter(Boolean).join(' / ')

  const filterEmpty = (arr) => arr.filter((f) => f.value && f.value.toString().trim())

  return {
    godName: d.godName || '',
    godIcon: d.godIcon || null,
    photo:   d.photo || null,
    name:    d.name || '',
    sections: [
      {
        title: 'PERSONAL DETAILS',
        fields: filterEmpty([
          { label: 'Date of Birth',    value: dobStr },
          { label: 'Time of Birth',    value: d.timeOfBirth },
          { label: 'Place of Birth',   value: d.placeOfBirth },
          { label: 'Religion',         value: d.religion },
          { label: 'Caste',            value: d.caste },
          { label: 'Mother Tongue',    value: d.motherTongue },
          { label: 'Gotra',            value: d.gotra },
          { label: 'Nakshatra',        value: d.nakshatra },
          { label: 'Rashi',            value: d.rashi },
          { label: 'Marital Status',   value: d.maritalStatus },
          { label: 'Complexion',       value: d.complexion },
          { label: 'Height',           value: d.height },
          { label: 'Weight',           value: d.weight },
          { label: 'Blood Group',      value: d.bloodGroup },
          { label: 'Higher Education', value: d.higherEducation },
          { label: 'Job / Occupation', value: d.occupation },
          { label: 'Salary / Income',  value: d.salary },
        ]),
      },
      {
        title: 'FAMILY DETAILS',
        fields: filterEmpty([
          { label: "Father's Name",       value: d.fatherName },
          { label: "Father's Occupation", value: d.fatherOccupation },
          { label: "Mother's Name",       value: d.motherName },
          { label: "Mother's Occupation", value: d.motherOccupation },
          { label: 'Brothers',            value: d.brothers },
          { label: 'Sisters',             value: d.sisters },
          { label: 'Uncle',               value: d.uncle },
          { label: 'Relatives',           value: d.relatives },
        ]),
      },
      {
        title: 'CONTACT DETAILS',
        fields: filterEmpty([
          { label: 'Mobile',   value: d.mobile },
          { label: 'WhatsApp', value: d.whatsapp },
          { label: 'Email',    value: d.email },
          { label: 'Address',  value: d.address },
        ]),
      },
    ],
  }
}

/**
 * Build high-resolution SVG text overlay matching the exact styling, scaling, and typography of the preview.
 */
function buildSvgOverlay(data, layout, imgW, imgH) {
  const BASE_WIDTH = 600
  const scale = imgW / BASE_WIDTH
  const lines = []

  // 1. Deity Name (Mangalacharan)
  if (data.godName && layout.godName) {
    const pos = layout.godName
    const fontSize = pos.fontSize * scale * 16
    const x = ((pos.left + pos.width / 2) / 100) * imgW
    const y = (pos.top / 100) * imgH + fontSize
    lines.push(
      `<text x="${x}" y="${y}" font-size="${fontSize}" fill="${pos.color}" font-family="Arial, 'Helvetica Neue', Helvetica, sans-serif" font-weight="${pos.bold ? 'bold' : 'normal'}" text-anchor="middle" letter-spacing="1.2px">${escXml(data.godName)}</text>`
    )
  }

  // 2. Candidate Name
  if (data.name && layout.name) {
    const pos = layout.name
    const fontSize = pos.fontSize * scale * 16
    const x = ((pos.left + pos.width / 2) / 100) * imgW
    const y = (pos.top / 100) * imgH + fontSize
    lines.push(
      `<text x="${x}" y="${y}" font-size="${fontSize}" fill="${pos.color}" font-family="Arial, 'Helvetica Neue', Helvetica, sans-serif" font-weight="${pos.bold ? 'bold' : '600'}" text-anchor="middle" letter-spacing="1.8px">${escXml(data.name)}</text>`
    )
  }

  // 3. Fields Block
  const flds = layout.fields
  const contentX = (flds.left / 100) * imgW
  const contentW = (flds.width / 100) * imgW
  const fontSize = flds.fontSize * scale * 16
  const headerFontSize = fontSize * 0.94
  const lineH = (flds.lineH / 100) * imgH

  // Fixed label column width for clean alignment
  const labelColWidth = contentW * 0.38
  const valueX = contentX + labelColWidth

  let currentY = (flds.top / 100) * imgH + fontSize

  let isFirstSection = true
  for (const sec of data.sections) {
    if (!sec.fields || sec.fields.length === 0) continue

    if (!isFirstSection) {
      currentY += lineH * 0.45
    }
    isFirstSection = false

    // Section Header Title
    lines.push(
      `<text x="${contentX}" y="${currentY}" font-size="${headerFontSize}" fill="${flds.labelColor}" font-family="Arial, 'Helvetica Neue', Helvetica, sans-serif" font-weight="bold" letter-spacing="1.5px">— ${escXml(sec.title)}</text>`
    )

    // Section Header Divider Line
    const lineY = currentY + headerFontSize * 0.32
    lines.push(
      `<line x1="${contentX}" y1="${lineY}" x2="${contentX + contentW}" y2="${lineY}" stroke="${flds.labelColor}" stroke-opacity="0.35" stroke-width="1.5" />`
    )

    currentY += lineH * 1.05

    // Field Rows
    for (const field of sec.fields) {
      if (currentY > imgH - 40) break

      lines.push(
        `<text x="${contentX}" y="${currentY}" font-size="${fontSize}" fill="${flds.labelColor}" font-family="Arial, 'Helvetica Neue', Helvetica, sans-serif" font-weight="bold">${escXml(field.label)}:</text>`
      )
      lines.push(
        `<text x="${valueX}" y="${currentY}" font-size="${fontSize}" fill="${flds.valueColor}" font-family="Arial, 'Helvetica Neue', Helvetica, sans-serif">${escXml(String(field.value))}</text>`
      )

      currentY += lineH
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${imgW}" height="${imgH}">\n${lines.join('\n')}\n</svg>`
}

/**
 * Main entry point — generates JPG + PDF for an order.
 * @param {import('../models/Order.js').default} order — populated with templateId
 */
export async function generateBiodata(order) {
  const template = order.templateId
  if (!template) throw new Error('Order is missing templateId')

  // Search multiple candidate directories for the template background file
  const candidatePaths = [
    template.filePath,
    template.filePath ? path.join(__dirname, '..', template.filePath) : null,
    template.filePath ? path.join(__dirname, '..', 'uploads', 'templates', path.basename(template.filePath)) : null,
    template.thumbnail ? path.join(__dirname, '..', template.thumbnail.replace(/^\/+/, '')) : null,
    template.thumbnail ? path.join(__dirname, '..', 'uploads', 'templates', path.basename(template.thumbnail)) : null,
    path.join(__dirname, '..', '..', 'public', 'templates', `${template.id || template._id}.png`),
    path.join(__dirname, '..', '..', 'public', 'templates', `${template.id || template._id}.jpg`),
    path.join(__dirname, '..', 'uploads', 'templates', `${template.id || template._id}.png`),
    path.join(__dirname, '..', 'uploads', 'templates', `${template.id || template._id}.jpg`),
  ].filter(Boolean)

  let templateFilePath = candidatePaths.find(p => fs.existsSync(p))
  if (!templateFilePath) {
    console.error('❌ Template candidate paths checked:', candidatePaths)
    throw new Error(`Template image file not found on disk for template: ${template.name || template._id}`)
  }

  const formData = order.formDataSnapshot || {}
  const rawLayout =
    order.customLayout && Object.keys(order.customLayout).length > 0
      ? order.customLayout
      : template.fieldLayout || {}
  const layout = resolveLayout(rawLayout)

  // 1. Template Dimensions
  const imgMeta = await sharp(templateFilePath).metadata()
  const imgW = imgMeta.width || 1240
  const imgH = imgMeta.height || 1754

  const data = extractBiodataData(formData)
  const compositeLayers = []

  // 2. God Icon layer
  if (data.godIcon && layout.godIcon) {
    const iconW = (layout.godIcon.width / 100) * imgW
    const iconH = (layout.godIcon.height / 100) * imgH
    const iconLeft = Math.round((layout.godIcon.left / 100) * imgW)
    const iconTop = Math.round((layout.godIcon.top / 100) * imgH)

    const iconBuffer = await loadGodIconBuffer(data.godIcon, iconW, iconH)
    if (iconBuffer) {
      compositeLayers.push({
        input: iconBuffer,
        left: iconLeft,
        top: iconTop,
      })
    }
  }

  // 3. Profile Photo layer
  if (data.photo && layout.photo && layout.photo.enabled !== false) {
    const photoW = (layout.photo.width / 100) * imgW
    const photoH = (layout.photo.height / 100) * imgH
    const photoLeft = Math.round((layout.photo.left / 100) * imgW)
    const photoTop = Math.round((layout.photo.top / 100) * imgH)

    const photoBuffer = await loadPhotoBuffer(data.photo, photoW, photoH, layout.photo.borderRadius)
    if (photoBuffer) {
      compositeLayers.push({
        input: photoBuffer,
        left: photoLeft,
        top: photoTop,
      })
    }
  }

  // 4. SVG Typography layer
  const svg = buildSvgOverlay(data, layout, imgW, imgH)
  compositeLayers.push({
    input: Buffer.from(svg),
    left: 0,
    top: 0,
  })

  // 5. Composite Sharp JPG
  const jpgFilename = `${order.orderId}-biodata.jpg`
  const jpgPath = path.join(OUTPUT_DIR, jpgFilename)

  await sharp(templateFilePath)
    .composite(compositeLayers)
    .jpeg({ quality: 95 })
    .toFile(jpgPath)

  // 6. Generate A4 PDF
  const pdfFilename = `${order.orderId}-biodata.pdf`
  const pdfPath = path.join(OUTPUT_DIR, pdfFilename)
  await jpgToPdf(jpgPath, pdfPath)

  return {
    jpgPath,
    pdfPath,
    jpgUrl: `/uploads/biodatas/${jpgFilename}`,
    pdfUrl: `/uploads/biodatas/${pdfFilename}`,
  }
}

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** Embed a JPG into an A4 PDF page */
function jpgToPdf(jpgPath, pdfPath) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 0 })
    const stream = fs.createWriteStream(pdfPath)
    doc.pipe(stream)

    const pageW = doc.page.width
    const pageH = doc.page.height

    doc.image(jpgPath, 0, 0, { width: pageW, height: pageH, fit: [pageW, pageH], align: 'center', valign: 'center' })
    doc.end()

    stream.on('finish', resolve)
    stream.on('error', reject)
  })
}

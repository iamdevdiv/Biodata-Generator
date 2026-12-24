import crypto from 'crypto'
import multer from 'multer'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadsBase = path.join(__dirname, '..', 'uploads')

function diskStorage(subdir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = path.join(uploadsBase, subdir)
      fs.mkdirSync(dir, { recursive: true })
      cb(null, dir)
    },
    // No extension yet. It is added after the content has been checked.
    filename: (_req, _file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(12).toString('hex')}`),
  })
}

function imageFilter(_req, file, cb) {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif', '.jfif']
  const ext = path.extname(file.originalname || '').toLowerCase()
  if (allowed.includes(ext) || (file.mimetype && file.mimetype.startsWith('image/'))) {
    cb(null, true)
  } else {
    cb(new Error('Only image files (JPG, PNG, WEBP, HEIC, etc.) are allowed'), false)
  }
}

const EXTENSIONS = { jpeg: '.jpg', png: '.png', webp: '.webp', heif: '.heic' }

async function keepOnlyRealImage(file) {
  if (!file) return
  const format = await sharp(file.path).metadata().then((m) => m.format).catch(() => null)
  const ext = EXTENSIONS[format]
  if (!ext) {
    fs.unlinkSync(file.path)
    throw new Error('Only JPG, PNG, WEBP or HEIC images are allowed')
  }
  fs.renameSync(file.path, file.path + ext)
  file.path += ext
  file.filename += ext
}

const checked = (upload) => ({
  single: (field) => {
    const receive = upload.single(field)
    return (req, res, next) =>
      receive(req, res, (err) => (err ? next(err) : keepOnlyRealImage(req.file).then(() => next(), next)))
  },
})

export const uploadScreenshot = checked(multer({
  storage: diskStorage('screenshots'),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: imageFilter,
}))

export const uploadQR = checked(multer({
  storage: diskStorage('qr'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: imageFilter,
}))

export const uploadTemplate = checked(multer({
  storage: diskStorage('templates'),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: imageFilter,
}))

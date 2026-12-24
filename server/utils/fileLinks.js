import crypto from 'crypto'

// Biodata files and payment screenshots are only served through links signed here
const LINK_LIFETIME_MS = 24 * 60 * 60 * 1000

const signature = (pathname, expires) =>
  crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${pathname}|${expires}`).digest('hex')

export const sameSecret = (a, b) => {
  const left = Buffer.from(String(a || ''))
  const right = Buffer.from(String(b || ''))
  return left.length > 0 && left.length === right.length && crypto.timingSafeEqual(left, right)
}

export function signFileUrl(url) {
  if (!url) return url
  const pathname = url.replace(/^https?:\/\/[^/]+/, '').split('?')[0]
  const expires = Date.now() + LINK_LIFETIME_MS
  return `${pathname}?expires=${expires}&signature=${signature(pathname, expires)}`
}

export function requireSignedFile(req, res, next) {
  const { expires, signature: given } = req.query
  if (!(Number(expires) > Date.now()) || !sameSecret(given, signature(req.baseUrl + req.path, Number(expires)))) {
    return res.status(403).json({ error: 'This download link is invalid or has expired.' })
  }
  next()
}

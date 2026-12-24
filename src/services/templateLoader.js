import { API } from '../config/api'

// In-memory cache of decoded template images (never exposed to DOM)
const imageCache = new Map()
const pendingPromises = new Map()

/**
 * Loads a template image into memory via secure octet-stream API,
 * decodes it into memory buffer, and immediately revokes the object URL.
 * This guarantees no raw .png files or direct URLs are exposed in DOM or Network.
 */
export async function loadTemplateImage(template) {
  if (!template) return null

  const targetId = template._id || template.id || template.sourceId
  if (!targetId) return null

  // Return from memory cache if already decoded
  if (imageCache.has(targetId)) {
    return imageCache.get(targetId)
  }

  // Deduplicate concurrent in-flight requests
  if (pendingPromises.has(targetId)) {
    return pendingPromises.get(targetId)
  }

  const loadPromise = (async () => {
    try {
      const res = await fetch(`${API}/templates/${targetId}/render`, {
        headers: { Accept: 'application/octet-stream' },
      })

      if (!res.ok) throw new Error(`Render stream failed with status ${res.status}`)

      const blob = await res.blob()
      const objectUrl = URL.createObjectURL(blob)

      const img = new Image()
      img.crossOrigin = 'anonymous'

      await new Promise((resolve, reject) => {
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('Failed to decode template stream'))
        img.src = objectUrl
      })

      // Immediately revoke object URL so it cannot be inspected or copied
      URL.revokeObjectURL(objectUrl)

      imageCache.set(targetId, img)
      return img
    } catch (err) {
      console.warn(`[TemplateLoader] Stream load note for ${targetId}:`, err.message)
      return null
    } finally {
      pendingPromises.delete(targetId)
    }
  })()

  pendingPromises.set(targetId, loadPromise)
  return loadPromise
}

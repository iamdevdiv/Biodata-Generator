import { defaultLayout } from '../data/defaultLayout'
import { API } from '../config/api'
const STORAGE_KEY = 'jodimaker_cached_templates'

let memoryCache = null

export function normalizeTemplate(t) {
  if (!t) return null
  const id = t._id || t.id || t.sourceId
  const layout = (t.fieldLayout && Object.keys(t.fieldLayout).length > 0)
    ? t.fieldLayout
    : (t.layout && Object.keys(t.layout).length > 0 ? t.layout : defaultLayout)

  const cleanUrl = (url) => {
    if (!url || typeof url !== 'string') return ''
    return url.replace(/^https?:\/\/[^/]+/, '')
  }

  const rawUrl = t.thumbnail || t.fileUrl || t.image || ''
  const finalUrl = cleanUrl(rawUrl)

  return {
    ...t,
    id,
    _id: t._id || id,
    sourceId: t.sourceId || id,
    name: t.name || 'Untitled Template',
    description: t.description || '',
    thumbnail: finalUrl,
    image: cleanUrl(t.fileUrl || rawUrl),
    fileUrl: cleanUrl(t.fileUrl || rawUrl),
    isPremium: Boolean(t.isPremium),
    price: Number(t.price || 0),
    salesCount: Number(t.salesCount || 0),
    createdAt: t.createdAt || null,
    sortOrder: Number(t.sortOrder || 0),
    layout,
    fieldLayout: layout,
    tags: t.tags || ['traditional'],
  }
}

export async function fetchTemplates(forceRefresh = false) {
  if (memoryCache && !forceRefresh) {
    return memoryCache
  }

  try {
    const res = await fetch(`${API}/templates`)
    if (!res.ok) throw new Error('Failed to fetch templates')
    const data = await res.json()
    const templates = (data.templates || []).map(normalizeTemplate)
    if (templates.length > 0) {
      memoryCache = templates
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
      } catch { /* storage full */ }
      return templates
    }
  } catch (err) {
    console.warn('Could not fetch templates from backend, checking local cache:', err.message)
  }

  // Fallback to localStorage cache if network failed
  try {
    const local = localStorage.getItem(STORAGE_KEY)
    if (local) {
      const parsed = JSON.parse(local)
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryCache = parsed.map(normalizeTemplate)
        return memoryCache
      }
    }
  } catch { /* parse error */ }

  return []
}

export async function fetchTemplateById(id) {
  if (!id) return null

  // Check in-memory cache first
  if (memoryCache) {
    const found = memoryCache.find(t => t.id === id || t._id === id || t.sourceId === id)
    if (found) return found
  }

  try {
    const res = await fetch(`${API}/templates/${id}`)
    if (res.ok) {
      const data = await res.json()
      if (data.template) {
        const norm = normalizeTemplate(data.template)
        return norm
      }
    }
  } catch (err) {
    console.warn(`Could not fetch template ${id}:`, err.message)
  }

  // Fallback to all templates search
  const all = await fetchTemplates()
  return all.find(t => t.id === id || t._id === id || t.sourceId === id) || all[0] || null
}

import { API } from '../config/api'
const STORAGE_KEY = 'jodimaker_cached_public_settings'

let memoryCache = null

export async function fetchPublicSettings(forceRefresh = false) {
  try {
    const res = await fetch(`${API}/settings/public`)
    if (res.ok) {
      const data = await res.json()
      if (data) {
        memoryCache = {
          ...data,
          dataRetentionDays: Number(data.dataRetentionDays || 30),
        }
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryCache))
        } catch { /* storage full */ }
        return memoryCache
      }
    }
  } catch (err) {
    console.warn('Could not fetch public settings from backend, using fallback/cache:', err.message)
  }

  if (memoryCache && !forceRefresh) {
    return memoryCache
  }

  try {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) {
      memoryCache = JSON.parse(cached)
      return memoryCache
    }
  } catch { /* storage fallback */ }

  return {
    dataRetentionDays: 30,
    referralEnabled: true,
    referralAmount: 50,
    siteTitle: 'JodiMaker',
    supportEmail: '',
    supportPhone: '',
    supportWhatsApp: '',
  }
}

import { useEffect, useState } from 'react'
import { fetchPublicSettings } from '../services/settings'

export default function usePublicSettings() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    fetchPublicSettings().then((data) => {
      if (mounted) {
        setSettings(data)
        setLoading(false)
      }
    })
    return () => {
      mounted = false
    }
  }, [])

  const siteTitle = settings?.siteTitle?.trim() || 'JodiMaker'
  const supportEmail = settings?.supportEmail?.trim() || ''
  const supportPhone = settings?.supportPhone?.trim() || ''
  const supportWhatsApp = settings?.supportWhatsApp?.trim() || ''
  const dataRetentionDays = Number(settings?.dataRetentionDays || 30)

  return {
    settings,
    siteTitle,
    supportEmail,
    supportPhone,
    supportWhatsApp,
    dataRetentionDays,
    loading,
    refresh: () => fetchPublicSettings(true).then(setSettings),
  }
}

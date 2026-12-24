import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { API } from '../config/api'

export default function TawkTo() {
  const location = useLocation()

  useEffect(() => {
    let isMounted = true

    async function initTawk() {
      try {
        // 1. Fetch public settings
        let propertyId = import.meta.env.VITE_TAWK_PROPERTY_ID || ''
        let widgetId = import.meta.env.VITE_TAWK_WIDGET_ID || ''
        let enabled = true

        try {
          const res = await fetch(`${API}/settings/public`).catch(() => null)
          if (res && res.ok) {
            const data = await res.json()
            if (data.tawkEnabled === false) enabled = false
            if (data.tawkPropertyId) propertyId = data.tawkPropertyId
            if (data.tawkWidgetId) widgetId = data.tawkWidgetId
          } else {
            const altRes = await fetch(`${API}/payment/settings/public`).catch(() => null)
            if (altRes && altRes.ok) {
              const data = await altRes.json()
              if (data.tawkEnabled === false) enabled = false
              if (data.tawkPropertyId) propertyId = data.tawkPropertyId
              if (data.tawkWidgetId) widgetId = data.tawkWidgetId
            }
          }
        } catch {
          // Fallback to env vars if fetch fails
        }

        if (!isMounted || !enabled) return

        const cleanProp = (propertyId || '').trim()
        const cleanWidget = (widgetId || '').trim()

        if (!cleanProp && !cleanWidget) return

        let embedUrl = ''
        if (cleanProp && cleanWidget) {
          embedUrl = `https://embed.tawk.to/${cleanProp}/${cleanWidget}`
        } else if (cleanWidget.includes('/')) {
          embedUrl = `https://embed.tawk.to/${cleanWidget}`
        } else if (cleanProp) {
          embedUrl = `https://embed.tawk.to/${cleanProp}/default`
        } else {
          // cleanWidget only
          embedUrl = `https://embed.tawk.to/${cleanWidget}/${cleanWidget}`
        }

        // Avoid duplicate script injections
        if (document.getElementById('tawk-script')) {
          return
        }

        window.Tawk_API = window.Tawk_API || {}
        window.Tawk_LoadStart = new Date()

        // Hook into Tawk onLoad to manage initial visibility based on path
        window.Tawk_API.onLoad = function () {
          if (window.location.pathname.startsWith('/admin')) {
            window.Tawk_API?.hideWidget?.()
          } else {
            window.Tawk_API?.showWidget?.()
          }
        }

        const script = document.createElement('script')
        script.id = 'tawk-script'
        script.async = true
        script.src = embedUrl
        script.charset = 'UTF-8'
        script.setAttribute('crossorigin', '*')
        document.head.appendChild(script)
      } catch (err) {
        console.warn('Tawk.to initialization notice:', err)
      }
    }

    initTawk()

    return () => {
      isMounted = false
    }
  }, [])

  // Hide or show widget on route changes
  useEffect(() => {
    if (typeof window !== 'undefined' && window.Tawk_API) {
      if (location.pathname.startsWith('/admin')) {
        window.Tawk_API?.hideWidget?.()
      } else {
        window.Tawk_API?.showWidget?.()
      }
    }
  }, [location.pathname])

  return null
}

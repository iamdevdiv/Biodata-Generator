import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Scrolls the window to the top instantly on every route change.
 * Place this inside <BrowserRouter> so it has access to location.
 */
export default function ScrollToTop() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    try {
      window.scrollTo(0, 0)
    } catch {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
  }, [pathname, search])

  return null
}

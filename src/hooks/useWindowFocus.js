import { useEffect, useState } from 'react'

/**
 * Custom hook that tracks whether the current window/tab has active user focus.
 * Detects application switching, tab changes, and external screen capture utilities (Snipping Tool).
 */
export default function useWindowFocus() {
  const [isFocused, setIsFocused] = useState(() => {
    return typeof document !== 'undefined' ? !document.hidden : true
  })

  useEffect(() => {
    const handleFocus = () => setIsFocused(true)
    const handleBlur = () => setIsFocused(false)
    const handleVisibilityChange = () => {
      setIsFocused(!document.hidden)
    }

    window.addEventListener('focus', handleFocus)
    window.addEventListener('blur', handleBlur)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('blur', handleBlur)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  return isFocused
}

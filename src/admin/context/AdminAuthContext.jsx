import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { API } from '../../config/api'

const AdminAuthContext = createContext(null)

export function AdminAuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try {
      const storedToken = localStorage.getItem('adminToken')
      const isRemembered = localStorage.getItem('adminRememberMe') === 'true'
      const hasSessionCookie = document.cookie
        .split(';')
        .some(c => c.trim().startsWith('admin_session_active='))

      // If remember me was chosen, persist across restarts (30 days)
      if (storedToken && isRemembered) {
        return storedToken
      }

      // If remember me was NOT chosen, persist only while browser window session is open across tabs
      if (storedToken && hasSessionCookie) {
        return storedToken
      }

      // Browser was closed and reopened without remember me: discard old token
      if (storedToken) {
        localStorage.removeItem('adminToken')
        localStorage.removeItem('adminUser')
        localStorage.removeItem('adminRememberMe')
      }
      return null
    } catch {
      return null
    }
  })

  const [user, setUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('adminUser')
      return storedUser ? JSON.parse(storedUser) : null
    } catch {
      return null
    }
  })

  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    try {
      localStorage.removeItem('adminToken')
      localStorage.removeItem('adminUser')
      localStorage.removeItem('adminRememberMe')
      document.cookie = 'admin_session_active=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    } catch { /* storage fallback */ }
    setToken(null)
    setUser(null)
  }, [])

  const fetchMe = useCallback(async (t) => {
    try {
      const res = await fetch(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${t}` },
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        try {
          localStorage.setItem('adminUser', JSON.stringify(data.user))
        } catch { /* storage fallback */ }
      } else if (res.status === 401 || res.status === 403) {
        // Token was explicitly rejected by server (expired or revoked)
        logout()
      }
    } catch (err) {
      // Network error or server temporarily restarting: DO NOT wipe token/log out
      console.warn('[AdminAuth] Server check note (offline/restarting):', err.message)
    } finally {
      setLoading(false)
    }
  }, [logout])

  useEffect(() => {
    if (token) fetchMe(token)
    else setLoading(false)
  }, [token, fetchMe])

  function login(newToken, userData, rememberMe = false) {
    try {
      localStorage.setItem('adminToken', newToken)
      localStorage.setItem('adminUser', JSON.stringify(userData))
      if (rememberMe) {
        localStorage.setItem('adminRememberMe', 'true')
        document.cookie = 'admin_session_active=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
      } else {
        localStorage.removeItem('adminRememberMe')
        // Set standard session cookie (no Expires attribute) shared across all tabs in browser
        document.cookie = 'admin_session_active=1; path=/; SameSite=Lax'
      }
    } catch { /* storage fallback */ }

    setToken(newToken)
    setUser(userData)
  }

  const isSuperAdmin = user?.role === 'superadmin'

  async function apiCall(path, options = {}) {
    try {
      const res = await fetch(`${API}${path}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      })
      const data = await res.json()
      if (!res.ok) {
        if (res.status === 401) {
          logout()
        }
        throw new Error(data.error || 'Request failed')
      }
      return data
    } catch (err) {
      throw err
    }
  }

  async function apiUpload(path, formData, method = 'POST') {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    })
    const data = await res.json()
    if (!res.ok) {
      if (res.status === 401) {
        logout()
      }
      throw new Error(data.error || 'Upload failed')
    }
    return data
  }

  return (
    <AdminAuthContext.Provider value={{ user, token, loading, login, logout, isSuperAdmin, apiCall, apiUpload }}>
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be inside AdminAuthProvider')
  return ctx
}

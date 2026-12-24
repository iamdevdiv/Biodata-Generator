/**
 * Centralized API base URL configuration.
 * In development (local): falls back to 'http://localhost:3001/api'
 * In production: uses same-origin relative path '/api' (proxied by Apache to backend)
 * Can also be overridden by setting VITE_API_URL at build time.
 */
export const API = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:3001/api')
export default API

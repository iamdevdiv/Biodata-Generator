import { useEffect, useState } from 'react'
import { fetchTemplates, fetchTemplateById, normalizeTemplate } from '../services/templates'

export default function useTemplates() {
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = async (force = false) => {
    setLoading(true)
    try {
      const data = await fetchTemplates(force)
      setTemplates(data)
      setError(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const getTemplate = (id) => {
    if (!id) return templates[0] || null
    return templates.find(t => t.id === id || t._id === id || t.sourceId === id) || null
  }

  return {
    templates,
    loading,
    error,
    refresh: () => load(true),
    getTemplate,
    fetchTemplateById,
  }
}

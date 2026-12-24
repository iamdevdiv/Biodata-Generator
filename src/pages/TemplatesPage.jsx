import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useTemplates from '../hooks/useTemplates'
import TemplateCard from '../components/TemplateCard'
import useLocalStorage from '../hooks/useLocalStorage'
import SEO from '../components/SEO'

const FILTERS = [
  { key: 'All', label: 'All Templates' },
  { key: 'Free', label: 'Free' },
  { key: 'Premium', label: 'Premium' },
]

export default function TemplatesPage() {
  const { templates, loading } = useTemplates()
  const [filter, setFilter] = useState('All')
  const [sortBy, setSortBy] = useState('sales') // 'sales' (Most Popular) is default
  const [, setSelectedTemplateId] = useLocalStorage('biodata_selected_template', null)
  const navigate = useNavigate()

  const freeCount = templates.filter(t => !t.isPremium).length
  const premiumCount = templates.filter(t => t.isPremium).length
  const hasMixedTiers = freeCount > 0 && premiumCount > 0
  const activeFilter = hasMixedTiers ? filter : 'All'

  const filteredAndSorted = templates
    .filter((t) => {
      if (activeFilter === 'Free') return !t.isPremium
      if (activeFilter === 'Premium') return t.isPremium
      return true
    })
    .sort((a, b) => {
      if (sortBy === 'latest') {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
        if (dateB !== dateA) return dateB - dateA
        return (b.id || '').localeCompare(a.id || '')
      }
      // Default: 'sales' (Most Popular)
      const salesA = Number(a.salesCount || 0)
      const salesB = Number(b.salesCount || 0)
      if (salesB !== salesA) return salesB - salesA
      return (a.sortOrder || 0) - (b.sortOrder || 0)
    })

  const handleUseTemplate = (template) => {
    setSelectedTemplateId(template.id)
    try {
      const stored = localStorage.getItem('biodata_form_data')
      const current = stored ? JSON.parse(stored) : {}
      localStorage.setItem('biodata_form_data', JSON.stringify({ ...current, selectedTemplateId: template.id }))
    } catch { /* storage fallback */ }
    navigate(`/create?template=${template.id}`)
  }

  const count = (key) => key === 'All'
    ? templates.length
    : templates.filter(t => key === 'Free' ? !t.isPremium : t.isPremium).length

  return (
    <div style={{ minHeight: '80vh', padding: '4rem 1.5rem 5rem' }}>
      <SEO
        title="Marriage Biodata Templates — Modern & Traditional Designs"
        description="Explore beautifully designed marriage biodata templates. High-resolution layouts ready for instant download in PDF and JPG format."
        canonicalUrl="https://biodata-generator-eight.vercel.app/templates"
      />
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <h1 className="section-title" style={{ marginBottom: '0.875rem' }}>
          Biodata Templates
        </h1>
        <p className="section-subtitle" style={{ margin: '0 auto 2rem' }}>
          Each template is designed to look professional both on screen and in print.
          Pick one, fill your details, and you're done.
        </p>

        {/* Controls Toolbar: Filter Tabs (if mixed tiers exist) & Sorting */}
        <div style={{
          maxWidth: '1100px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: hasMixedTiers ? 'space-between' : 'flex-end',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.06)',
          padding: '0.75rem 1.25rem',
          borderRadius: '0.875rem',
        }}>
          {/* Filter tabs — only visible when there's a mix of free & premium templates */}
          {hasMixedTiers && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  style={{
                    padding: '0.45rem 1.15rem',
                    borderRadius: '999px',
                    border: `1px solid ${activeFilter === f.key ? 'rgba(200,169,81,0.55)' : 'rgba(255,255,255,0.1)'}`,
                    background: activeFilter === f.key ? 'rgba(200,169,81,0.1)' : 'transparent',
                    color: activeFilter === f.key ? '#C8A951' : '#6B7280',
                    fontFamily: 'var(--font-family-sans)',
                    fontWeight: 600, fontSize: '0.875rem',
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}
                >
                  {f.label}
                  <span style={{ marginLeft: '0.4rem', opacity: 0.6, fontWeight: 400 }}>
                    ({count(f.key)})
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Sort Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginLeft: hasMixedTiers ? 'auto' : 0 }}>
            <label htmlFor="sort-templates" style={{ color: '#9CA3AF', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              <i className="fa-solid fa-arrow-down-wide-short" style={{ color: '#C8A951' }} />
              <span>Sort:</span>
            </label>
            <select
              id="sort-templates"
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="form-select"
              style={{
                width: 'auto',
                minWidth: '150px',
                padding: '0.45rem 2.25rem 0.45rem 0.85rem',
                fontSize: '0.875rem',
                borderRadius: '0.5rem',
                cursor: 'pointer',
              }}
            >
              <option value="sales">Most Popular</option>
              <option value="latest">Latest Added</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="container-lg">
        {filteredAndSorted.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 0', color: '#6B7280' }}>
            <i className="fa-regular fa-face-sad-tear" style={{ fontSize: '2.5rem', marginBottom: '1rem', display: 'block' }} />
            <p>No templates in this category yet.</p>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1.5rem',
          }}>
            {filteredAndSorted.map((t) => (
              <TemplateCard
                key={t.id}
                template={t}
                onSelect={handleUseTemplate}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

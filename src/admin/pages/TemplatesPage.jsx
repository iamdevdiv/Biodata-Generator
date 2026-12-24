import { useEffect, useRef, useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAdminAuth } from '../context/AdminAuthContext'
import LayoutEditor from '../../components/LayoutEditor'
import ConfirmModal from '../../components/ConfirmModal'
import useToast from '../../hooks/useToast'
import AutoMarquee from '../../components/AutoMarquee'

export default function TemplatesPage() {
  const { apiCall, apiUpload, isSuperAdmin } = useAdminAuth()
  const { toast } = useToast()
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState(null)
  const [form, setForm] = useState({ name: '', description: '', price: '99', isPremium: true })
  const [editing, setEditing] = useState(null)
  const [templateToDelete, setTemplateToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const fileRef = useRef(null)

  const load = () => {
    setLoading(true)
    apiCall('/templates/admin')
      .then(d => setTemplates(d.templates || []))
      .catch(e => toast.error(e.message || 'Failed to load templates'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  async function upload(e) {
    e.preventDefault()
    if (!file) {
      toast.warning('Please choose a background image to upload.')
      return
    }
    setUploading(true)
    try {
      const body = new FormData()
      Object.entries(form).forEach(([key, value]) => body.append(key, value))
      body.append('file', file)
      await apiUpload('/templates', body)
      setFile(null)
      setForm({ name: '', description: '', price: '99', isPremium: true })
      toast.success('Template uploaded successfully!')
      load()
    } catch (e) {
      toast.error(e.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  async function save(template, changes) {
    try {
      const targetId = template._id || template.id || template.sourceId
      await apiCall(`/templates/${targetId}`, { method: 'PATCH', body: JSON.stringify(changes) })
      toast.success(`Template "${template.name}" updated.`)
      await load()
    } catch (e) {
      toast.error(`Error saving template: ${e.message}`)
      throw e
    }
  }

  async function confirmDelete() {
    if (!templateToDelete) return
    setDeleting(true)
    try {
      const targetId = templateToDelete._id || templateToDelete.id || templateToDelete.sourceId
      await apiCall(`/templates/${targetId}`, { method: 'DELETE' })
      toast.success(`Template "${templateToDelete.name}" deleted successfully.`)
      setTemplateToDelete(null)
      load()
    } catch (e) {
      toast.error(e.message || 'Failed to delete template')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem' }}>
        <h1 className="admin-title">Template management</h1>
        <p className="admin-muted">Upload backgrounds, set price and availability, then tune layouts using a full-screen live preview.</p>

        {isSuperAdmin && (
          <form className="glass-card admin-form-grid" onSubmit={upload} style={{ padding: '1.25rem', margin: '1.25rem 0', background: 'rgba(19, 15, 42, 0.6)' }}>
            <input className="form-input" required placeholder="Template name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <input className="form-input" placeholder="Description (optional)" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            {form.isPremium && (
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <span style={{ position: 'absolute', left: '0.75rem', color: '#C8A951', fontWeight: 'bold' }}>₹</span>
                <input className="form-input" type="number" min="0" placeholder="Price" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} style={{ paddingLeft: '1.75rem' }} />
              </div>
            )}
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#D1D5DB', fontSize: '0.85rem', cursor: 'pointer' }}>
              <label className="admin-switch" style={{ margin: 0 }}>
                <input type="checkbox" checked={form.isPremium} onChange={e => setForm({ ...form, isPremium: e.target.checked, price: e.target.checked ? (form.price > 0 ? form.price : '99') : '0' })} />
                <span className="admin-switch-track"></span>
              </label>
              <span style={{ minWidth: 0, overflow: 'hidden' }}><AutoMarquee>Premium template</AutoMarquee></span>
            </label>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setFile(e.target.files?.[0] || null)} hidden />
            <button type="button" className="btn-outline admin-file-button" onClick={() => fileRef.current?.click()} style={{ fontSize: '0.82rem', padding: '0.45rem 0.65rem' }}>
              <i className="fa-solid fa-image" style={{ marginRight: '0.35rem', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                <AutoMarquee>{file ? file.name : 'Choose background image'}</AutoMarquee>
              </div>
            </button>
            <button className="btn-primary" disabled={uploading} style={{ fontSize: '0.85rem', padding: '0.65rem 1rem' }}>
              {uploading ? <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '0.35rem' }} /> : <i className="fa-solid fa-cloud-arrow-up" style={{ marginRight: '0.35rem' }} />}
              <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                <AutoMarquee>{uploading ? 'Uploading...' : 'Upload template'}</AutoMarquee>
              </div>
            </button>
          </form>
        )}

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '30vh' }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#C8A951' }} />
          </div>
        ) : (
          <div className="admin-template-grid">
            {templates.map(template => (
              <TemplateCard
                key={template._id}
                template={template}
                isSuperAdmin={isSuperAdmin}
                onSave={save}
                onDelete={() => setTemplateToDelete(template)}
                onLayout={() => setEditing(template)}
              />
            ))}
          </div>
        )}

        {editing && (
          <LayoutEditor
            template={editing}
            useSampleData={true}
            onClose={() => setEditing(null)}
            isWatermarked={false}
            enableSecurity={false}
            onSave={async fieldLayout => {
              await save(editing, { fieldLayout })
              setEditing(null)
            }}
          />
        )}

        {templateToDelete && (
          <ConfirmModal
            isOpen={Boolean(templateToDelete)}
            onClose={() => setTemplateToDelete(null)}
            onConfirm={confirmDelete}
            title="Delete Template?"
            message={`Are you sure you want to delete "${templateToDelete.name}"? Existing orders created with this template will remain safe, but new users will no longer see it.`}
            confirmText="Delete Template"
            cancelText="Keep Template"
            variant="danger"
            isLoading={deleting}
          />
        )}
      </div>
    </AdminLayout>
  )
}

function TemplateCard({ template, isSuperAdmin, onSave, onDelete, onLayout }) {
  const [price, setPrice] = useState(template.price || 0)
  const [premium, setPremium] = useState(Boolean(template.isPremium))
  const [enabled, setEnabled] = useState(Boolean(template.isEnabled))

  useEffect(() => {
    setPrice(template.price || 0)
    setPremium(Boolean(template.isPremium))
    setEnabled(Boolean(template.isEnabled))
  }, [template])

  const handleToggleVisible = async (val) => {
    setEnabled(val)
    await onSave(template, { isEnabled: val })
  }

  const handleTogglePremium = async (val) => {
    setPremium(val)
    const newPrice = val ? (Number(price) > 0 ? Number(price) : 99) : 0
    setPrice(newPrice)
    await onSave(template, { isPremium: val, price: newPrice })
  }

  const handlePriceBlur = async () => {
    const numPrice = Math.max(0, Number(price) || 0)
    setPrice(numPrice)
    if (numPrice !== template.price) {
      await onSave(template, { price: numPrice })
    }
  }

  const handlePriceKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.target.blur()
    }
  }

  return (
    <article className="admin-tmpl-card">
      {/* Thumbnail with floating status badges */}
      <div className="admin-tmpl-thumb-wrap">
        <img
          src={(template.thumbnail || template.fileUrl || '').replace(/^https?:\/\/[^/]+/, '')}
          alt={template.name}
          className="admin-tmpl-thumb"
        />

        {/* Tier Badge (Top-Left) */}
        <span className={`admin-tmpl-badge-tier ${premium ? 'is-premium' : 'is-free'}`}>
          {premium ? (
            <>
              <i className="fa-solid fa-crown" /> ₹{price || 0}
            </>
          ) : (
            'FREE'
          )}
        </span>

        {/* Visibility Badge (Top-Right) */}
        <span className={`admin-tmpl-badge-status ${enabled ? 'is-active' : 'is-hidden'}`}>
          <i className={`fa-solid ${enabled ? 'fa-eye' : 'fa-eye-slash'}`} />
          {enabled ? 'Live' : 'Hidden'}
        </span>
      </div>

      {/* Card Body */}
      <div className="admin-tmpl-body">
        <h3 className="admin-tmpl-title" title={template.name}>
          {template.name}
        </h3>

        {/* Controls Container (Consistent fixed height across all cards) */}
        <div className="admin-tmpl-controls">
          {/* Row 1: Visibility */}
          <div className="admin-tmpl-row">
            <span className="admin-tmpl-row-label">
              <i className="fa-solid fa-globe" style={{ width: 14 }} /> Visibility
            </span>
            <label className="admin-switch">
              <input
                type="checkbox"
                checked={enabled}
                onChange={e => handleToggleVisible(e.target.checked)}
              />
              <span className="admin-switch-track"></span>
            </label>
          </div>

          {/* Row 2: Premium Toggle (Superadmin only) */}
          {isSuperAdmin && (
            <div className="admin-tmpl-row">
              <span className="admin-tmpl-row-label">
                <i className="fa-solid fa-gem" style={{ width: 14, color: premium ? '#C8A951' : undefined }} /> Premium
              </span>
              <label className="admin-switch">
                <input
                  type="checkbox"
                  checked={premium}
                  onChange={e => handleTogglePremium(e.target.checked)}
                />
                <span className="admin-switch-track"></span>
              </label>
            </div>
          )}

          {/* Row 3: Price Setting / Free Notice (Always renders to maintain uniform height) */}
          {isSuperAdmin && (
            <div className="admin-tmpl-price-box">
              {premium ? (
                <>
                  <span className="admin-tmpl-row-label" style={{ fontSize: '0.78rem' }}>
                    Price:
                  </span>
                  <div className="admin-tmpl-price-input-wrap">
                    <span className="currency">₹</span>
                    <input
                      type="number"
                      min="0"
                      value={price}
                      onChange={e => setPrice(e.target.value)}
                      onBlur={handlePriceBlur}
                      onKeyDown={handlePriceKeyDown}
                      title="Press Enter or click away to save"
                    />
                  </div>
                </>
              ) : (
                <div className="admin-tmpl-free-note">
                  <i className="fa-solid fa-circle-check" /> Free template
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions (Always aligned to bottom across cards) */}
        <div className="admin-tmpl-footer">
          <button
            type="button"
            className="admin-tmpl-btn-adjust"
            onClick={onLayout}
          >
            <i className="fa-solid fa-pen-ruler" /> Edit Layout
          </button>

          {isSuperAdmin && (
            <button
              type="button"
              className="admin-tmpl-btn-del"
              title="Delete template"
              onClick={() => onDelete(template)}
            >
              <i className="fa-solid fa-trash-can" />
            </button>
          )}
        </div>
      </div>
    </article>
  )
}


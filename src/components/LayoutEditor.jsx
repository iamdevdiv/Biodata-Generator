import { useRef, useState, useEffect } from 'react'
import BiodataPreview from './BiodataPreview'
import ConfirmModal from './ConfirmModal'
import { defaultLayout } from '../data/defaultLayout'

export default function LayoutEditor({
  template,
  initialLayout,
  formData,
  useSampleData = false,
  onClose,
  onSave,
  title = 'LIVE LAYOUT EDITOR',
  subtitle,
  saveButtonText = 'Save Layout',
  isWatermarked = true,
  enableSecurity = true,
}) {
  const getTemplateDefaultLayout = () => {
    if (template?.fieldLayout && Object.keys(template.fieldLayout).length > 0) {
      return JSON.parse(JSON.stringify(template.fieldLayout))
    }
    if (template?.layout && Object.keys(template.layout).length > 0) {
      return JSON.parse(JSON.stringify(template.layout))
    }
    return JSON.parse(JSON.stringify(defaultLayout))
  }

  const [layout, setLayout] = useState(() => {
    if (initialLayout && Object.keys(initialLayout).length > 0) {
      return JSON.parse(JSON.stringify(initialLayout))
    }
    return getTemplateDefaultLayout()
  })
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('fields')
  const [photo, setPhoto] = useState(formData?.photo || (useSampleData ? '/favicon.svg' : null))
  const [modalConfig, setModalConfig] = useState(null)
  const photoInputRef = useRef(null)

  // Prevent background page scrolling while layout editor modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [])

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      setPhoto(ev.target.result)
      set('photo', 'enabled', true)
    }
    reader.readAsDataURL(file)
  }

  const set = (section, field, value) => {
    setLayout(current => ({
      ...current,
      [section]: { ...(current[section] || {}), [field]: value }
    }))
  }

  const handleReset = () => {
    setModalConfig({
      title: 'Reset Layout?',
      message: 'Are you sure you want to reset this layout to default positions and sizes? Any unsaved layout adjustments will be restored to defaults.',
      confirmText: 'Reset to Defaults',
      variant: 'warning',
      showCancel: true,
      onConfirm: () => {
        const defaults = getTemplateDefaultLayout()
        setLayout(defaults)
        setModalConfig(null)
      }
    })
  }

  async function handleSave() {
    setSaving(true)
    try {
      await onSave(layout)
    } catch (err) {
      console.error('Save layout error:', err)
      setModalConfig({
        title: 'Save Failed',
        message: err.message || 'An error occurred while saving the layout. Please try again.',
        confirmText: 'Got It',
        variant: 'danger',
        showCancel: false,
        onConfirm: () => setModalConfig(null)
      })
    } finally {
      setSaving(false)
    }
  }

  const renderSliderControl = (section, field, label, min = 0, max = 100, step = 0.5, unit = '%') => {
    const val = layout[section]?.[field] ?? (defaultLayout[section]?.[field] || 0)
    return (
      <div className="editor-field-row" key={field}>
        <div className="editor-field-label-wrap">
          <span>{label}</span>
          <span className="editor-field-val">{val}{unit}</span>
        </div>
        <div className="editor-slider-wrap">
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={val}
            onChange={e => set(section, field, Number(e.target.value))}
          />
          <input
            type="number"
            className="editor-slider-num"
            min={min}
            max={max}
            step={step}
            value={val}
            onChange={e => set(section, field, Number(e.target.value))}
          />
        </div>
      </div>
    )
  }

  const renderColorControl = (section, field, label) => {
    const val = layout[section]?.[field] || '#C8A951'
    return (
      <div className="editor-color-row" key={field}>
        <span style={{ fontSize: '0.78rem', color: '#D1D5DB' }}>{label}</span>
        <div className="editor-color-btn-wrap">
          <span className="editor-color-hex">{val}</span>
          <input
            type="color"
            className="editor-color-picker-input"
            value={val}
            onChange={e => set(section, field, e.target.value)}
          />
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'god', label: 'Deity', icon: 'fa-om' },
    { id: 'name', label: 'Name', icon: 'fa-user' },
    { id: 'photo', label: 'Photo', icon: 'fa-image' },
    { id: 'fields', label: 'Fields', icon: 'fa-list-check' },
  ]

  return (
    <div className="template-editor" role="dialog" aria-modal="true" aria-label="Adjust biodata layout">
      <header>
        <div className="header-title-wrap">
          <button className="btn-ghost" onClick={onClose} style={{ padding: '0.4rem 0.6rem', color: '#9CA3AF' }}>
            <i className="fa-solid fa-arrow-left" /> Back
          </button>
          <div>
            <small>{title}</small>
            <h2>{subtitle || template?.name || 'Template'}</h2>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn-outline"
            onClick={handleReset}
            style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
          >
            <i className="fa-solid fa-rotate-left" /> Reset Defaults
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={saving}
            onClick={handleSave}
            style={{ fontSize: '0.8rem', padding: '0.45rem 1.15rem' }}
          >
            <i className="fa-solid fa-floppy-disk" /> {saving ? 'Saving…' : saveButtonText}
          </button>
        </div>
      </header>

      <div className="template-editor-body">
        {/* Left Inspector Sidebar */}
        <aside className="template-editor-controls">
          {/* Segmented Tab Navigation */}
          <nav className="editor-nav-tabs">
            {tabs.map(t => (
              <button
                key={t.id}
                type="button"
                className={`editor-nav-tab ${activeTab === t.id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                <i className={`fa-solid ${t.icon}`} />
                <span>{t.label}</span>
              </button>
            ))}
          </nav>

          {/* Tab 1: Header & Deity */}
          {activeTab === 'god' && (
            <div className="editor-panel">
              <div className="editor-group">
                <div className="editor-group-header">Blessing Heading</div>
                {renderSliderControl('godName', 'top', 'Top Offset', 0, 50, 0.5, '%')}
                {renderSliderControl('godName', 'width', 'Width', 20, 100, 1, '%')}
                {renderSliderControl('godName', 'fontSize', 'Font Size', 0.5, 2.0, 0.05, 'rem')}
                {renderColorControl('godName', 'color', 'Text Color')}
              </div>

              <div className="editor-group">
                <div className="editor-group-header">Deity Icon (Ganesh/Om)</div>
                {renderSliderControl('godIcon', 'top', 'Top Offset', 0, 50, 0.5, '%')}
                {renderSliderControl('godIcon', 'left', 'Left Offset', 0, 100, 0.5, '%')}
                {renderSliderControl('godIcon', 'width', 'Icon Width', 4, 30, 0.5, '%')}
                {renderSliderControl('godIcon', 'height', 'Icon Height', 4, 30, 0.5, '%')}
              </div>
            </div>
          )}

          {/* Tab 2: Candidate Name */}
          {activeTab === 'name' && (
            <div className="editor-panel">
              <div className="editor-group">
                <div className="editor-group-header">Candidate Name</div>
                {renderSliderControl('name', 'top', 'Top Position', 5, 60, 0.5, '%')}
                {renderSliderControl('name', 'left', 'Left Position', 0, 100, 0.5, '%')}
                {renderSliderControl('name', 'width', 'Width', 20, 100, 1, '%')}
                {renderSliderControl('name', 'fontSize', 'Font Size', 0.8, 2.5, 0.05, 'rem')}
                {renderColorControl('name', 'color', 'Name Color')}
              </div>
            </div>
          )}

          {/* Tab 3: Photo */}
          {activeTab === 'photo' && (
            <div className="editor-panel">
              <div className="editor-group">
                <div className="editor-group-header">{photo ? 'Photo Preview' : 'Photo (None Uploaded)'}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.2rem 0' }}>
                  {photo ? (
                    <img
                      src={photo}
                      alt="Photo Preview"
                      style={{
                        width: '52px',
                        height: '52px',
                        objectFit: 'cover',
                        borderRadius: `${layout.photo?.borderRadius ?? 6}%`,
                        border: '1px solid rgba(200, 169, 81, 0.5)',
                        background: 'rgba(255,255,255,0.06)',
                        flexShrink: 0,
                        transition: 'border-radius 0.2s ease',
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: `${layout.photo?.borderRadius ?? 6}%`,
                      border: '1px dashed rgba(200, 169, 81, 0.35)',
                      background: 'rgba(255,255,255,0.03)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#6B7280',
                      fontSize: '1.25rem',
                      flexShrink: 0,
                    }}>
                      <i className="fa-solid fa-user" />
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      style={{ display: 'none' }}
                    />
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '0.35rem 0.65rem', fontSize: '0.76rem' }}
                        onClick={() => photoInputRef.current?.click()}
                      >
                        <i className="fa-solid fa-cloud-arrow-up" /> {photo ? 'Replace' : 'Upload'}
                      </button>
                      {photo && (
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ padding: '0.35rem 0.65rem', fontSize: '0.76rem', color: '#F87171' }}
                          onClick={() => setPhoto(null)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#D1D5DB', fontSize: '0.8rem', cursor: 'pointer', userSelect: 'none' }}>
                      <input
                        type="checkbox"
                        checked={layout.photo?.enabled !== false}
                        onChange={(e) => set('photo', 'enabled', e.target.checked)}
                      />
                      <span style={{ color: layout.photo?.enabled !== false ? '#34D399' : '#F87171', fontWeight: 600 }}>
                        {layout.photo?.enabled !== false ? 'Photo is Enabled on Template' : 'Photo is Disabled'}
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="editor-group">
                <div className="editor-group-header">Photo Box Dimensions & Position</div>
                {renderSliderControl('photo', 'top', 'Top Position', 0, 60, 0.5, '%')}
                {renderSliderControl('photo', 'left', 'Left Position', 0, 100, 0.5, '%')}
                {renderSliderControl('photo', 'width', 'Photo Width', 10, 50, 0.5, '%')}
                {renderSliderControl('photo', 'height', 'Photo Height', 10, 50, 0.5, '%')}
                {renderSliderControl('photo', 'borderRadius', 'Corner Radius (Border Radius)', 0, 50, 1, '%')}

                {/* Quick shape presets */}
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
                  {[
                    { label: 'Square (0%)', val: 0 },
                    { label: 'Rounded (6%)', val: 6 },
                    { label: 'Pill (20%)', val: 20 },
                    { label: 'Circle (50%)', val: 50 },
                  ].map(preset => {
                    const currentVal = layout.photo?.borderRadius ?? 6
                    const isSelected = currentVal === preset.val
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        className="btn-ghost"
                        style={{
                          flex: 1,
                          padding: '0.3rem 0.2rem',
                          fontSize: '0.72rem',
                          borderRadius: '0.375rem',
                          border: isSelected ? '1px solid #C8A951' : '1px solid rgba(255,255,255,0.08)',
                          color: isSelected ? '#C8A951' : '#9CA3AF',
                          background: isSelected ? 'rgba(200,169,81,0.12)' : 'transparent',
                          textAlign: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onClick={() => set('photo', 'borderRadius', preset.val)}
                      >
                        {preset.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Data Fields */}
          {activeTab === 'fields' && (
            <div className="editor-panel">
              <div className="editor-group">
                <div className="editor-group-header">Content Area Boundaries</div>
                {renderSliderControl('fields', 'top', 'Top Position', 10, 60, 0.5, '%')}
                {renderSliderControl('fields', 'left', 'Left Margin', 0, 30, 0.5, '%')}
                {renderSliderControl('fields', 'width', 'Content Width', 50, 100, 1, '%')}
              </div>

              <div className="editor-group">
                <div className="editor-group-header">Typography & Spacing</div>
                {renderSliderControl('fields', 'fontSize', 'Text Size', 0.5, 1.2, 0.02, 'rem')}
                {renderSliderControl('fields', 'lineH', 'Row Spacing', 1.0, 6.0, 0.1, '%')}
              </div>

              <div className="editor-group">
                <div className="editor-group-header">Colors</div>
                {renderColorControl('fields', 'labelColor', 'Labels Color')}
                {renderColorControl('fields', 'valueColor', 'Values Color')}
              </div>
            </div>
          )}
        </aside>

        {/* Live Canvas Workspace */}
        <main className="template-editor-canvas-wrap">
          <div
            className="template-editor-canvas-frame"
            onContextMenu={(e) => { if (enableSecurity) e.preventDefault() }}
            onDragStart={(e) => { if (enableSecurity) e.preventDefault() }}
          >
            <BiodataPreview
              formData={{
                ...(formData || {}),
                photo: photo,
              }}
              template={{
                ...template,
                image: template?.image || template?.fileUrl || template?.thumbnail,
                layout,
              }}
              customLayout={layout}
              useSampleData={useSampleData}
              isWatermarked={isWatermarked}
              enableSecurity={enableSecurity}
            />
          </div>
        </main>
      </div>

      {modalConfig && (
        <ConfirmModal
          isOpen={Boolean(modalConfig)}
          onClose={() => setModalConfig(null)}
          onConfirm={modalConfig.onConfirm}
          title={modalConfig.title}
          message={modalConfig.message}
          confirmText={modalConfig.confirmText}
          cancelText={modalConfig.cancelText}
          showCancel={modalConfig.showCancel !== false}
          variant={modalConfig.variant || 'danger'}
        />
      )}
    </div>
  )
}

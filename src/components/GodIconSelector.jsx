import { useState, useRef } from 'react'
import { GOD_ICON_CATEGORIES } from '../data/godIcons'
import { GOD_NAMES } from '../data/formFields'

export default function GodIconSelector({ currentIcon, currentName, onSelectIcon, onSelectName, onClose }) {
  const [activeCategory, setActiveCategory] = useState('hindu')
  const [showNamePicker, setShowNamePicker] = useState(false)
  const [customName, setCustomName] = useState('')
  const fileRef = useRef(null)

  const category = GOD_ICON_CATEGORIES.find((c) => c.id === activeCategory)

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      onSelectIcon(ev.target.result)
      onClose()
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '560px' }}
      >
        {/* Header */}
        <div style={{
          padding: '1.25rem 1.5rem 1rem',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <h3 style={{
              fontFamily: 'var(--font-family-display)',
              fontWeight: 600, fontSize: '1.1875rem', color: '#F1EFE7',
            }}>
              Select Deity / God Icon
            </h3>
            <p style={{ color: '#6B7280', fontSize: '0.8125rem', marginTop: '0.25rem' }}>
              Choose an icon to represent your faith in the biodata
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '8px',
              width: '32px', height: '32px',
              color: '#9CA3AF', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1rem', flexShrink: 0,
            }}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <div style={{ padding: '1.25rem 1.5rem' }}>
          {/* Tab: God Name vs God Icon */}
          <div style={{ display: 'flex', gap: '0.625rem', marginBottom: '1.25rem' }}>
            <button
              onClick={() => setShowNamePicker(false)}
              style={{
                flex: 1, padding: '0.625rem',
                background: !showNamePicker ? 'rgba(155, 27, 48, 0.2)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${!showNamePicker ? 'rgba(155,27,48,0.5)' : 'rgba(255,255,255,0.08)'}`,
                borderRadius: '0.625rem', color: !showNamePicker ? '#FF8BA0' : '#6B7280',
                fontFamily: 'var(--font-family-sans)', fontWeight: 500, fontSize: '0.875rem',
                cursor: 'pointer', transition: 'all 0.2s',
              }}
            >
              <i className="fa-solid fa-image" style={{ marginRight: '0.375rem' }} />Icon
            </button>
            <button
              onClick={() => setShowNamePicker(true)}
              style={{
                flex: 1, padding: '0.625rem',
                background: showNamePicker ? 'rgba(200, 169, 81, 0.15)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${showNamePicker ? 'rgba(200,169,81,0.45)' : 'rgba(255,255,255,0.08)'}`,
                borderRadius: '0.625rem', color: showNamePicker ? '#C8A951' : '#6B7280',
                fontFamily: 'var(--font-family-sans)', fontWeight: 500, fontSize: '0.875rem',
                cursor: 'pointer', transition: 'all 0.2s',
              }}
            >
              <i className="fa-solid fa-pen" style={{ marginRight: '0.375rem' }} /> Deity Name
            </button>
          </div>

          {!showNamePicker ? (
            <>
              {/* Upload custom */}
              <button
                onClick={() => fileRef.current?.click()}
                style={{
                  width: '100%', padding: '0.75rem',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px dashed rgba(200,169,81,0.3)',
                  borderRadius: '0.625rem', color: '#C8A951',
                  fontFamily: 'var(--font-family-sans)', fontWeight: 500, fontSize: '0.875rem',
                  cursor: 'pointer', marginBottom: '1rem',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',

                  transition: 'all 0.2s',
                }}
              >
                <i className="fa-solid fa-upload" style={{ marginRight: '0.375rem' }} />
                Upload your own icon
              </button>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />

              {/* Religion tabs */}
              <div style={{
                display: 'flex', gap: '0.5rem', flexWrap: 'wrap',
                marginBottom: '1rem',
              }}>
                {GOD_ICON_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    style={{
                      padding: '0.375rem 0.875rem',
                      borderRadius: '999px',
                      border: `1px solid ${activeCategory === cat.id ? cat.color : 'rgba(255,255,255,0.08)'}`,
                      background: activeCategory === cat.id
                        ? `${cat.color}22`
                        : 'rgba(255,255,255,0.03)',
                      color: activeCategory === cat.id ? cat.color : '#6B7280',
                      fontFamily: 'var(--font-family-sans)',
                      fontWeight: activeCategory === cat.id ? 600 : 400,
                      fontSize: '0.8125rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Icon grid */}
              <div className="god-icon-grid" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(6, 1fr)',
                gap: '0.625rem',
                maxHeight: '280px',
                overflowY: 'auto',
                padding: '0.25rem',
              }}>
                {category?.icons.map((icon) => (
                  <div
                    key={icon.id}
                    onClick={() => { onSelectIcon(icon.src); onClose() }}
                    style={{
                      aspectRatio: '1',
                      borderRadius: '0.5rem',
                      overflow: 'hidden',
                      border: currentIcon === icon.src
                        ? '2px solid #C8A951'
                        : '1px solid rgba(255,255,255,0.08)',
                      cursor: 'pointer',
                      background: 'rgba(255,255,255,0.04)',
                      transition: 'all 0.2s',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = 'rgba(200,169,81,0.5)'
                      e.currentTarget.style.transform = 'scale(1.08)'
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = currentIcon === icon.src ? '#C8A951' : 'rgba(255,255,255,0.08)'
                      e.currentTarget.style.transform = 'scale(1)'
                    }}
                  >
                    <img
                      src={icon.src}
                      alt={icon.alt}
                      style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }}
                      onError={e => { e.target.style.display = 'none'; e.target.parentNode.innerHTML = '<i class="fa-solid fa-om" style="font-size:1.375rem;color:#4B5563"></i>' }}
                    />
                  </div>
                ))}
              </div>
            </>
          ) : (
            /* Deity Name Picker */
            <div>
              <input
                type="text"
                className="form-input"
                placeholder="Type custom deity name..."
                value={customName}
                onChange={e => setCustomName(e.target.value)}
                style={{ marginBottom: '1rem' }}
              />
              {customName && (
                <button
                  className="btn-primary"
                  style={{ width: '100%', marginBottom: '1rem', padding: '0.625rem' }}
                  onClick={() => { onSelectName(customName); onClose() }}
                >
                  Use "{customName}"
                </button>
              )}
              <p style={{ color: '#4B5563', fontSize: '0.8125rem', marginBottom: '0.75rem' }}>
                Or choose from common deity names:
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '300px', overflowY: 'auto' }}>
                {GOD_NAMES.map((name) => (
                  <button
                    key={name}
                    onClick={() => { onSelectName(name); onClose() }}
                    style={{
                      width: '100%', padding: '0.875rem 1rem',
                      background: currentName === name ? 'rgba(200,169,81,0.12)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${currentName === name ? 'rgba(200,169,81,0.4)' : 'rgba(255,255,255,0.07)'}`,
                      borderRadius: '0.625rem',
                      color: currentName === name ? '#C8A951' : '#9CA3AF',
                      fontFamily: 'var(--font-family-display)',
                      fontSize: '0.9375rem',
                      cursor: 'pointer', textAlign: 'left',
                      transition: 'all 0.2s',
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {currentIcon && !showNamePicker && (
          <div style={{
            padding: '1rem 1.5rem',
            borderTop: '1px solid rgba(255,255,255,0.07)',
            display: 'flex', gap: '0.75rem', justifyContent: 'flex-end',
          }}>
            <button
              className="btn-ghost"
              onClick={() => { onSelectIcon(null); onClose() }}
            >
              Remove Icon
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

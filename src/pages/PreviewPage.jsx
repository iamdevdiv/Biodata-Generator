import { useNavigate, Link } from 'react-router-dom'
import useBiodataForm from '../hooks/useBiodataForm'
import BiodataPreview from '../components/BiodataPreview'
import useTemplates from '../hooks/useTemplates'
import useToast from '../hooks/useToast'
import TemplateCard from '../components/TemplateCard'
import TemplateCanvas from '../components/TemplateCanvas'
import LayoutEditor from '../components/LayoutEditor'
import usePublicSettings from '../hooks/usePublicSettings'
import SEO from '../components/SEO'
import { useState, useEffect } from 'react'

export default function PreviewPage() {
  const { formData, updateField, updateFields } = useBiodataForm()
  const { templates, getTemplate } = useTemplates()
  const { dataRetentionDays, siteTitle } = usePublicSettings()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [showTemplateDrawer, setShowTemplateDrawer] = useState(false)
  const [showLayoutEditor, setShowLayoutEditor] = useState(false)
  const [securityNotice, setSecurityNotice] = useState('')

  const template = getTemplate(formData.selectedTemplateId)
  const hasData = Boolean(formData.name && formData.name.trim())
  const activeLayout = formData.customLayout || template?.fieldLayout || template?.layout

  const handleProceedToPayment = () => {
    if (!hasData) {
      toast.error('Please enter your Full Name in the form before ordering.')
      navigate('/create?step=2')
      return
    }
    if (!formData.selectedTemplateId || !template) {
      toast.warning('Please select a template to proceed.')
      setShowTemplateDrawer(true)
      return
    }
    navigate('/payment')
  }

  // Intercept PrintScreen, right click, and Ctrl+P shortcuts to show helpful notification
  useEffect(() => {
    const handleContextMenu = (e) => {
      if (e.target.closest('.template-canvas') || e.target.closest('.template-canvas-container')) {
        e.preventDefault()
      }
    }

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault()
        setSecurityNotice('Printing is disabled on the preview draft. Complete your order to download the official, high-quality PDF!')
        setTimeout(() => setSecurityNotice(''), 4500)
      }
    }

    const handleKeyUp = (e) => {
      if (e.key === 'PrintScreen') {
        // Clear clipboard if possible or alert user
        setSecurityNotice('Preview is protected. Download official high-resolution files after checkout.')
      }
    }

    window.addEventListener('contextmenu', handleContextMenu)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('contextmenu', handleContextMenu)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  return (
    <div style={{ minHeight: '80vh', padding: '3rem 1.5rem 5rem' }}>
      <SEO
        title="Preview Your Marriage Biodata"
        description="Review your marriage biodata formatting and design before downloading."
        noIndex={true}
      />
      {/* Print-only locked document message */}
      <div className="print-protection-notice">
        <h3>Draft Preview Printing Disabled</h3>
        <p>
          This is a protected web preview. Please complete your order on {siteTitle} to download your official, crystal-clear PDF and WhatsApp-ready JPG files without watermarks.
        </p>
      </div>

      <div className="container-lg">
        {/* Security Notification Banner Toast */}
        {securityNotice && (
          <div
            style={{
              position: 'fixed',
              bottom: '2rem',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 99999,
              background: 'linear-gradient(135deg, #1E1738 0%, #0E0A22 100%)',
              border: '1px solid #C8A951',
              boxShadow: '0 12px 40px rgba(0,0,0,0.8), 0 0 20px rgba(200,169,81,0.2)',
              borderRadius: '0.875rem',
              padding: '0.875rem 1.35rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
              color: '#F1EFE7',
              maxWidth: '90vw',
              width: '560px',
              animation: 'fadeIn 0.2s ease-out',
            }}
          >
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'rgba(200, 169, 81, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <i className="fa-solid fa-shield-halved" style={{ color: '#C8A951', fontSize: '1rem' }} />
            </div>
            <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.45, flex: 1, color: '#E5E7EB' }}>
              {securityNotice}
            </p>
            <button
              type="button"
              onClick={() => setSecurityNotice('')}
              style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', padding: '0.25rem' }}
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>
        )}

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem',
        }}>
          <div>
            <Link to="/create?step=5" style={{ color: '#9CA3AF', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
              <i className="fa-solid fa-arrow-left" /> Back to Edit Form
            </Link>
            <h1 className="section-title" style={{ fontSize: '1.75rem' }}>Preview Your Biodata</h1>
          </div>

          <div className="responsive-btn-group">
            <button
              className="btn-ghost"
              onClick={() => setShowTemplateDrawer(true)}
            >
              <i className="fa-solid fa-palette" />
              Change Template
            </button>

            <button
              className="btn-outline"
              onClick={() => setShowLayoutEditor(true)}
              disabled={!template}
            >
              <i className="fa-solid fa-sliders" />
              Adjust Layout
            </button>

            <button
              type="button"
              className="btn-primary"
              onClick={handleProceedToPayment}
              style={{
                opacity: (!formData.selectedTemplateId || !hasData) ? 0.75 : 1,
              }}
            >
              {template?.isPremium ? 'Proceed to Order' : 'Get Free Biodata'}
              <i className="fa-solid fa-arrow-right" />
            </button>
          </div>
        </div>

        {/* Main layout */}
        <div className="preview-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem', alignItems: 'start' }}>
          {/* Left: preview container */}
          <div style={{ position: 'relative' }}>
            {!formData.selectedTemplateId && (
              <div style={{
                position: 'absolute', inset: 0,
                background: 'rgba(10,5,18,0.92)',
                borderRadius: '1rem', zIndex: 10,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                gap: '1rem', padding: '2rem', textAlign: 'center',
              }}>
                <i className="fa-solid fa-palette" style={{ fontSize: '2.5rem', color: '#C8A951' }} />
                <p style={{ color: '#F1EFE7', fontWeight: 600, fontSize: '1.125rem' }}>
                  No template selected.{' '}
                  <button
                    onClick={() => setShowTemplateDrawer(true)}
                    style={{ color: '#C8A951', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', fontWeight: 700 }}
                  >
                    Choose one
                  </button>
                </p>
              </div>
            )}

            {/* A4 container */}
            <div style={{
              background: '#0D0818',
              border: '1px solid rgba(200,169,81,0.2)',
              borderRadius: '1rem',
              padding: '1.5rem',
              boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
            }}>
              <BiodataPreview
                template={{
                  ...template,
                  layout: activeLayout,
                }}
                formData={formData}
                customLayout={activeLayout}
                useSampleData={!hasData}
                isWatermarked={true}
                enableSecurity={true}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {template && (
              <div className="glass-card" style={{ padding: '1.25rem' }}>
                <p style={{ color: '#6B7280', fontSize: '0.8125rem', marginBottom: '0.75rem', fontWeight: 500 }}>Selected Template</p>
                <div style={{ display: 'flex', gap: '0.875rem', alignItems: 'center' }}>
                  <div style={{ width: '52px', height: '70px', borderRadius: '0.375rem', overflow: 'hidden', flexShrink: 0 }}>
                    <TemplateCanvas
                      template={template}
                      style={{ width: '100%', height: '100%' }}
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: '#F1EFE7', fontSize: '0.9375rem', marginBottom: '0.25rem' }}>
                      {template.name}
                    </div>
                    <div style={{ display: 'flex', gap: '0.375rem', alignItems: 'center' }}>
                      <span className={template.isPremium ? 'badge-gold' : 'badge-free'}>
                        {template.isPremium ? 'Premium' : 'Free'}
                      </span>
                      {template.isPremium && (
                        <span style={{ color: '#C8A951', fontWeight: 700, fontSize: '0.875rem' }}>
                          ₹{template.price}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  className="btn-ghost"
                  style={{ width: '100%', marginTop: '0.875rem', fontSize: '0.8125rem', padding: '0.5rem' }}
                  onClick={() => setShowTemplateDrawer(true)}
                >
                  Change Template
                </button>
              </div>
            )}

            {/* Order summary card */}
            <div className="glass-card" style={{ padding: '1.5rem' }}>
              <h3 style={{
                fontFamily: 'var(--font-family-display)',
                fontWeight: 600, fontSize: '1.0625rem', color: '#F1EFE7',
                marginBottom: '1rem',
              }}>
                Order Summary
              </h3>

              <p style={{ color: '#6B7280', fontSize: '0.875rem', lineHeight: 1.65, marginBottom: '1.25rem' }}>
                {template?.isPremium
                  ? 'Pay securely and receive your biodata as a high-resolution PDF and JPG within a few hours.'
                  : 'Receive your free biodata as a high-resolution PDF and JPG within a few hours.'}
              </p>

              {['PDF and JPG files included', 'High resolution, print-ready quality', 'Corrections available after delivery', 'Delivered within a few hours'].map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                  <i className="fa-solid fa-check" style={{ color: '#34D399', flexShrink: 0, marginTop: '3px', fontSize: '0.8125rem' }} />
                  <span style={{ color: '#9CA3AF', fontSize: '0.875rem' }}>{item}</span>
                </div>
              ))}

              <div style={{ height: '1px', background: 'rgba(255,255,255,0.07)', margin: '1.125rem 0' }} />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.125rem' }}>
                <span style={{ color: '#9CA3AF', fontSize: '0.9375rem' }}>Amount:</span>
                <span style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 800, fontSize: '1.5rem',
                  color: template?.isPremium ? '#C8A951' : '#34D399',
                }}>
                  {template?.isPremium ? `₹${template.price}` : 'Free'}
                </span>
              </div>

              <button
                type="button"
                className="btn-primary"
                style={{
                  width: '100%',
                  fontSize: '1rem',
                  padding: '0.875rem',
                  opacity: (!formData.selectedTemplateId || !hasData) ? 0.75 : 1,
                }}
                onClick={handleProceedToPayment}
              >
                {template?.isPremium ? 'Proceed to Order' : 'Download Free Biodata'}
                <i className="fa-solid fa-arrow-right" />
              </button>
            </div>

            <div style={{ padding: '0.75rem 0.875rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '0.625rem', display: 'flex', gap: '0.5rem' }}>
              <i className="fa-solid fa-lock" style={{ color: '#6B7280', flexShrink: 0, marginTop: '2px', fontSize: '0.8125rem' }} />
              <p style={{ color: '#4B5563', fontSize: '0.8125rem', lineHeight: 1.6 }}>
                Your data is private and deleted automatically after {dataRetentionDays} days.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Template drawer */}
      {showTemplateDrawer && (
        <div className="modal-overlay" onClick={() => setShowTemplateDrawer(false)}>
          <div className="modal-box" style={{ maxWidth: '680px', maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <div style={{
              padding: '1.125rem 1.5rem',
              borderBottom: '1px solid rgba(255,255,255,0.07)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <h3 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 600, fontSize: '1.0625rem', color: '#F1EFE7' }}>
                <i className="fa-solid fa-palette" style={{ color: '#C8A951', marginRight: '0.5rem' }} />
                Change Template
              </h3>
              <button onClick={() => setShowTemplateDrawer(false)} style={{
                background: 'none', border: 'none', color: '#6B7280',
                cursor: 'pointer', fontSize: '1.125rem',
              }}>
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div style={{ padding: '1.25rem', overflowY: 'auto', maxHeight: 'calc(90vh - 72px)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                {templates.map(t => {
                  const isSelected = formData.selectedTemplateId === t.id || formData.selectedTemplateId === t._id || formData.selectedTemplateId === t.sourceId
                  return (
                    <TemplateCard
                      key={t.id || t._id}
                      template={t}
                      isSelected={isSelected}
                      onSelect={(selectedTmpl) => {
                        const target = selectedTmpl || t
                        const targetId = target.id || target._id || target.sourceId
                        updateFields({
                          selectedTemplateId: targetId,
                          customLayout: null,
                        })
                        setShowTemplateDrawer(false)
                      }}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Layout Editor Modal */}
      {showLayoutEditor && template && (
        <LayoutEditor
          template={template}
          formData={formData}
          initialLayout={activeLayout}
          useSampleData={!hasData}
          title="FINE-TUNE BIODATA LAYOUT"
          subtitle={`${template.name} · Preview & Adjust`}
          saveButtonText="Apply Layout"
          onClose={() => setShowLayoutEditor(false)}
          onSave={async (newLayout) => {
            updateField('customLayout', newLayout)
            setShowLayoutEditor(false)
          }}
        />
      )}
    </div>
  )
}

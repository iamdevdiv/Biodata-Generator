import { useRef, useEffect, useState, useCallback } from 'react'
import { defaultLayout } from '../data/defaultLayout'
import { loadTemplateImage } from '../services/templateLoader'
import useWindowFocus from '../hooks/useWindowFocus'
import usePublicSettings from '../hooks/usePublicSettings'

const SECTION_LABELS = {
  personal: 'Personal Details',
  family:   'Family Details',
  contact:  'Contact Details',
}

const SECTION_COLORS = {
  personal: '#C8A951',
  family:   '#FF8BA0',
  contact:  '#7DD3FC',
}

/**
 * BiodataPreview renders the selected template image
 * with user's biodata text overlaid using absolute positioning.
 * Features built-in preview protections:
 * - Direct Canvas-Baked Watermark
 * - Window Focus Loss Blur Shield
 * - Right-Click, Selection & Drag Restrictions
 * - Layer Obfuscation
 */
export default function BiodataPreview({
  formData,
  template,
  customLayout,
  useSampleData = false,
  isWatermarked = true,
  enableSecurity = true,
}) {
  const containerRef = useRef(null)
  const watermarkCanvasRef = useRef(null)
  const bgCanvasRef = useRef(null)
  const bgImgRef = useRef(null)
  const [scale, setScale] = useState(1)
  const isWindowFocused = useWindowFocus()
  const { siteTitle } = usePublicSettings()

  // Base reference width for font scaling
  const BASE_WIDTH = 600

  // Draw background template image directly to canvas buffer
  const drawBackground = useCallback(() => {
    const canvas = bgCanvasRef.current
    const container = containerRef.current
    const img = bgImgRef.current
    if (!canvas || !container || !img || img.naturalWidth === 0) return

    const rect = container.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    const width = rect.width
    const height = rect.height

    if (width === 0 || height === 0) return

    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.scale(dpr, dpr)

    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight)
    const renderW = img.naturalWidth * scale
    const renderH = img.naturalHeight * scale
    const offsetX = (width - renderW) / 2
    const offsetY = (height - renderH) / 2

    ctx.drawImage(img, offsetX, offsetY, renderW, renderH)
  }, [])

  // Load template image into memory via secure stream
  useEffect(() => {
    if (!template) return
    let isMounted = true

    loadTemplateImage(template).then(img => {
      if (!isMounted || !img) return
      bgImgRef.current = img
      drawBackground()
    })

    return () => {
      isMounted = false
    }
  }, [template, drawBackground])

  // Draw repeating diagonal watermark directly into HTML5 canvas buffer
  const drawWatermark = useCallback(() => {
    const canvas = watermarkCanvasRef.current
    const container = containerRef.current
    if (!canvas || !container || !isWatermarked) return

    const rect = container.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    const width = rect.width
    const height = rect.height

    if (width === 0 || height === 0) return

    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.scale(dpr, dpr)

    const text = `${(siteTitle || 'JodiMaker').toUpperCase()} PREVIEW  •  UNPAID DRAFT`
    ctx.font = "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    // Dynamically calculate exact text width + ample spacing so text NEVER overlaps
    const textWidth = ctx.measureText(text).width
    const stepX = textWidth + 110 // Guaranteed 110px horizontal gap
    const stepY = 120 // Clean vertical line spacing

    const diagonal = Math.sqrt(width * width + height * height)

    ctx.save()
    ctx.translate(width / 2, height / 2)
    ctx.rotate(-Math.PI / 6) // -30 deg diagonal

    let rowIndex = 0
    for (let y = -diagonal; y <= diagonal; y += stepY) {
      const offsetX = (rowIndex % 2 === 0) ? 0 : stepX / 2
      for (let x = -diagonal; x <= diagonal; x += stepX) {
        // Alternating subtle gold and soft white
        ctx.fillStyle = (rowIndex % 2 === 0)
          ? 'rgba(200, 169, 81, 0.20)'
          : 'rgba(241, 239, 231, 0.15)'
        ctx.fillText(text, x + offsetX, y)
      }
      rowIndex++
    }
    ctx.restore()
  }, [isWatermarked, siteTitle])

  useEffect(() => {
    const updateScale = () => {
      if (containerRef.current) {
        setScale(containerRef.current.offsetWidth / BASE_WIDTH)
        drawBackground()
        drawWatermark()
      }
    }
    updateScale()
    const ro = new ResizeObserver(updateScale)
    if (containerRef.current) ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [drawBackground, drawWatermark])

  useEffect(() => {
    drawBackground()
    drawWatermark()
  }, [drawBackground, drawWatermark, template, formData, customLayout])

  if (!template) {
    return (
      <div style={{
        aspectRatio: '210/297',
        background: 'rgba(255,255,255,0.03)',
        border: '2px dashed rgba(200,169,81,0.2)',
        borderRadius: '0.5rem',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: '0.75rem',
      }}>
        <span style={{ fontSize: '3rem' }}>🎨</span>
        <p style={{ color: '#6B7280', fontSize: '0.9375rem' }}>No template selected</p>
      </div>
    )
  }

  const rawLayout = customLayout || template?.layout || template?.fieldLayout || formData?.customLayout || {}
  const layout = {
    godName: { ...defaultLayout.godName, ...(rawLayout.godName || {}) },
    godIcon: { ...defaultLayout.godIcon, ...(rawLayout.godIcon || {}) },
    photo:   { ...defaultLayout.photo,   ...(rawLayout.photo || {}) },
    name:    { ...defaultLayout.name,    ...(rawLayout.name || {}) },
    fields:  { ...defaultLayout.fields,  ...(rawLayout.fields || {}) },
  }

  // Sample data for preview mode
  const sample = {
    godName:          '॥ Shree Ganeshay Namah ॥',
    godIcon:          '/god-icons/god-icon-3-1.png',
    photo:            '/favicon.svg',
    name:             'Priya Sharma',
    personal: [
      { label: 'Date of Birth', value: '15 / 08 / 1998' },
      { label: 'Time of Birth', value: '10:30 AM' },
      { label: 'Place of Birth', value: 'Mumbai, Maharashtra' },
      { label: 'Religion', value: 'Hindu' },
      { label: 'Caste', value: 'Brahmin' },
      { label: 'Gotra', value: 'Kashyapa' },
      { label: 'Nakshatra', value: 'Rohini' },
      { label: 'Rashi', value: 'Taurus (Vrishabha)' },
      { label: 'Height', value: '5 ft. 4 in. (163 cm)' },
      { label: 'Complexion', value: 'Fair' },
      { label: 'Blood Group', value: 'B+' },
      { label: 'Higher Education', value: 'B.Tech in Computer Science' },
      { label: 'Job / Occupation', value: 'Software Engineer at TCS' },
      { label: 'Salary / Income', value: '₹8 LPA' },
    ],
    family: [
      { label: "Father's Name", value: 'Ramesh Sharma' },
      { label: "Father's Occupation", value: 'Business' },
      { label: "Mother's Name", value: 'Sunita Sharma' },
      { label: 'Brothers', value: '1 (Married)' },
      { label: 'Sisters', value: 'None' },
    ],
    contact: [
      { label: 'Mobile', value: '+91 98765 43210' },
      { label: 'Email', value: 'priya.sharma@email.com' },
      { label: 'Address', value: 'Andheri West, Mumbai - 400053' },
    ],
  }

  // Actual fields from form data
  const buildActualFields = () => {
    const d = formData || {}
    const dobStr = d.dob || [d.dobDay, d.dobMonth, d.dobYear].filter(Boolean).join(' / ')

    const filterEmpty = arr => arr.filter(f => f.value && f.value.toString().trim())
    return {
      godName: d.godName || (useSampleData ? sample.godName : ''),
      godIcon: d.godIcon || (useSampleData ? sample.godIcon : null),
      photo: d.photo || (useSampleData ? sample.photo : null),
      name: d.name || (useSampleData ? sample.name : ''),
      personal: filterEmpty([
        { label: 'Date of Birth',    value: dobStr },
        { label: 'Time of Birth',    value: d.timeOfBirth },
        { label: 'Place of Birth',   value: d.placeOfBirth },
        { label: 'Religion',         value: d.religion },
        { label: 'Caste',            value: d.caste },
        { label: 'Mother Tongue',    value: d.motherTongue },
        { label: 'Gotra',            value: d.gotra },
        { label: 'Nakshatra',        value: d.nakshatra },
        { label: 'Rashi',            value: d.rashi },
        { label: 'Marital Status',   value: d.maritalStatus },
        { label: 'Complexion',       value: d.complexion },
        { label: 'Height',           value: d.height },
        { label: 'Weight',           value: d.weight },
        { label: 'Blood Group',      value: d.bloodGroup },
        { label: 'Higher Education', value: d.higherEducation },
        { label: 'Job / Occupation', value: d.occupation },
        { label: 'Salary / Income',  value: d.salary },
      ]),
      family: filterEmpty([
        { label: "Father's Name",       value: d.fatherName },
        { label: "Father's Occupation", value: d.fatherOccupation },
        { label: "Mother's Name",       value: d.motherName },
        { label: "Mother's Occupation", value: d.motherOccupation },
        { label: 'Brothers',            value: d.brothers },
        { label: 'Sisters',             value: d.sisters },
        { label: 'Uncle',               value: d.uncle },
        { label: 'Relatives',           value: d.relatives },
      ]),
      contact: filterEmpty([
        { label: 'Mobile',   value: d.mobile },
        { label: 'WhatsApp', value: d.whatsapp },
        { label: 'Email',    value: d.email },
        { label: 'Address',  value: d.address },
      ]),
    }
  }

  const data = useSampleData
    ? {
        ...sample,
        ...(formData || {}),
        photo: (formData && formData.photo !== undefined) ? formData.photo : sample.photo,
        godIcon: (formData && formData.godIcon !== undefined) ? formData.godIcon : sample.godIcon,
        godName: (formData && formData.godName !== undefined) ? formData.godName : sample.godName,
        name: (formData && formData.name) || sample.name,
      }
    : buildActualFields()
  const flds = layout.fields
  const fs = flds.fontSize * scale

  // Collect all field rows in display order
  const allRows = []
  const pushSection = (label, rows, color) => {
    if (rows.length === 0) return
    allRows.push({ type: 'header', label, color })
    rows.forEach(r => allRows.push({ type: 'field', ...r }))
  }
  pushSection('Personal Details', data.personal, flds.labelColor)
  pushSection('Family Details', data.family, flds.labelColor)
  pushSection('Contact Details', data.contact, flds.labelColor)

  const isShieldActive = enableSecurity && !isWindowFocused

  return (
    <div
      ref={containerRef}
      className="template-canvas print-protected-preview"
      onContextMenu={(e) => { if (enableSecurity) e.preventDefault() }}
      onDragStart={(e) => { if (enableSecurity) e.preventDefault() }}
      style={{
        position: 'relative',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        overflow: 'hidden',
        borderRadius: '0.5rem',
      }}
    >
      {/* Content wrapper with focus-loss blur filter */}
      <div style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        filter: isShieldActive ? 'blur(16px)' : 'none',
        opacity: isShieldActive ? 0.2 : 1,
        transition: 'filter 0.2s ease, opacity 0.2s ease',
      }}>
        {/* Background template drawn dynamically to canvas buffer */}
        <canvas
          ref={bgCanvasRef}
          className="preview-template-canvas"
          onContextMenu={(e) => { if (enableSecurity) e.preventDefault() }}
          onDragStart={(e) => { if (enableSecurity) e.preventDefault() }}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', pointerEvents: 'none', background: '#0D091B' }}
        />

        {/* God Icon overlay */}
        {data.godIcon && layout.godIcon && (
          <img
            src={data.godIcon}
            alt="Deity"
            draggable={false}
            onContextMenu={(e) => { if (enableSecurity) e.preventDefault() }}
            style={{
              position: 'absolute',
              top: `${layout.godIcon.top}%`,
              left: `${layout.godIcon.left}%`,
              width: `${layout.godIcon.width}%`,
              height: `${layout.godIcon.height}%`,
              objectFit: 'contain',
              pointerEvents: 'none',
            }}
            onError={e => e.target.style.display = 'none'}
          />
        )}

        {/* God Name overlay */}
        {data.godName && layout.godName && (
          <div style={{
            position: 'absolute',
            top: `${layout.godName.top}%`,
            left: `${layout.godName.left}%`,
            width: `${layout.godName.width}%`,
            fontSize: `${layout.godName.fontSize * scale}rem`,
            color: layout.godName.color,
            fontWeight: layout.godName.bold ? 700 : 400,
            fontFamily: 'var(--font-family-display)',
            textAlign: layout.godName.align || 'center',
            lineHeight: 1.3,
            letterSpacing: '0.03em',
            pointerEvents: 'none',
          }}>
            {data.godName}
          </div>
        )}

        {/* Photo overlay */}
        {data.photo && layout.photo && layout.photo.enabled !== false && (
          <img
            src={data.photo}
            alt="Profile"
            draggable={false}
            onContextMenu={(e) => { if (enableSecurity) e.preventDefault() }}
            style={{
              position: 'absolute',
              top: `${layout.photo.top}%`,
              left: `${layout.photo.left}%`,
              width: `${layout.photo.width}%`,
              height: `${layout.photo.height}%`,
              objectFit: 'cover',
              borderRadius: `${layout.photo.borderRadius ?? 6}%`,
              boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
              border: '1px solid rgba(200, 169, 81, 0.4)',
              background: 'rgba(255,255,255,0.06)',
              transition: 'border-radius 0.2s ease',
              pointerEvents: 'none',
            }}
            onError={e => { e.target.style.display = 'none' }}
          />
        )}

        {/* Name overlay */}
        {data.name && layout.name && (
          <div style={{
            position: 'absolute',
            top: `${layout.name.top}%`,
            left: `${layout.name.left}%`,
            width: `${layout.name.width}%`,
            fontSize: `${layout.name.fontSize * scale}rem`,
            color: layout.name.color,
            fontWeight: layout.name.bold ? 700 : 600,
            fontFamily: 'var(--font-family-display)',
            textAlign: layout.name.align || 'center',
            letterSpacing: '0.04em',
            pointerEvents: 'none',
          }}>
            {data.name}
          </div>
        )}

        {/* Fields overlay — stacked rows */}
        <div style={{
          position: 'absolute',
          top: `${flds.top}%`,
          left: `${flds.left}%`,
          width: `${flds.width}%`,
          pointerEvents: 'none',
        }}>
          {allRows.map((row, i) => {
            if (row.type === 'header') {
              return (
                <div key={`h-${i}`} style={{
                  fontSize: `${fs * 0.88}rem`,
                  fontWeight: 700,
                  color: row.color,
                  fontFamily: 'var(--font-family-display)',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  marginTop: i === 0 ? '0' : `${flds.lineH * 0.6}%`,
                  marginBottom: '0.1em',
                  borderBottom: `1px solid ${row.color}44`,
                  paddingBottom: '0.1em',
                }}>
                  — {row.label}
                </div>
              )
            }
            return (
              <div key={`f-${i}`} style={{
                display: 'flex',
                gap: '0.25em',
                lineHeight: 1.4,
                marginBottom: `${flds.lineH * 0.25}%`,
              }}>
                <span style={{
                  fontSize: `${fs}rem`,
                  color: flds.labelColor,
                  fontWeight: 600,
                  fontFamily: 'var(--font-family-sans)',
                  whiteSpace: 'nowrap',
                  minWidth: '35%',
                  flexShrink: 0,
                }}>
                  {row.label}:
                </span>
                <span style={{
                  fontSize: `${fs}rem`,
                  color: flds.valueColor,
                  fontFamily: 'var(--font-family-sans)',
                  fontWeight: 400,
                }}>
                  {row.value}
                </span>
              </div>
            )
          })}
        </div>

        {/* Direct Canvas-Baked Watermark Overlay */}
        {isWatermarked && (
          <canvas
            ref={watermarkCanvasRef}
            className="preview-watermark-canvas"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 25,
            }}
          />
        )}

        {/* Security & Canvas Obfuscation Layer */}
        <div
          className="canvas-interaction-shield"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 26,
            pointerEvents: 'none',
            background: 'transparent',
          }}
        />
      </div>

      {/* Inactive Window Focus-Loss Shield Overlay */}
      {isShieldActive && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 35,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(9, 6, 20, 0.75)',
            backdropFilter: 'blur(10px)',
            borderRadius: '0.5rem',
            textAlign: 'center',
            padding: '1.5rem',
            color: '#F1EFE7',
            cursor: 'pointer',
          }}
        >
          <div style={{
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            background: 'rgba(200, 169, 81, 0.15)',
            border: '1px solid rgba(200, 169, 81, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '0.85rem',
            boxShadow: '0 0 25px rgba(200, 169, 81, 0.2)',
          }}>
            <i className="fa-solid fa-eye-slash" style={{ color: '#C8A951', fontSize: '1.25rem' }} />
          </div>
          <h4 style={{
            fontFamily: 'var(--font-family-display)',
            fontWeight: 700,
            fontSize: '1.1rem',
            color: '#F1EFE7',
            marginBottom: '0.35rem',
          }}>
            Preview Paused
          </h4>
          <p style={{ color: '#9CA3AF', fontSize: '0.8125rem', maxWidth: '240px', lineHeight: 1.5 }}>
            Click anywhere back on this window to resume viewing your biodata.
          </p>
        </div>
      )}
    </div>
  )
}

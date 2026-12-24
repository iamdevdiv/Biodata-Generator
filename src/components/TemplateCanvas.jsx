import { useEffect, useRef, useState } from 'react'
import { loadTemplateImage } from '../services/templateLoader'

/**
 * TemplateCanvas renders template images dynamically on an HTML5 canvas buffer
 * via a secure binary stream rather than exposing raw image URLs in DOM <img> tags.
 * This prevents users from inspecting devtools or downloading raw template assets.
 */
export default function TemplateCanvas({
  template,
  className = '',
  style = {},
  aspectRatio = '210/297',
  objectFit = 'cover',
  enableSecurity = true,
}) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const imgRef = useRef(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!template) return

    let isMounted = true
    setLoaded(false)
    setError(false)

    const draw = () => {
      const canvas = canvasRef.current
      const container = containerRef.current
      const img = imgRef.current
      if (!canvas || !container || !img || !isMounted) return

      const rect = container.getBoundingClientRect()
      const width = rect.width || container.offsetWidth || 300
      const height = rect.height || container.offsetHeight || (width * 297) / 210

      if (width === 0 || height === 0) return

      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.scale(dpr, dpr)

      if (objectFit === 'cover') {
        const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight)
        const renderW = img.naturalWidth * scale
        const renderH = img.naturalHeight * scale
        const offsetX = (width - renderW) / 2
        const offsetY = (height - renderH) / 2
        ctx.drawImage(img, offsetX, offsetY, renderW, renderH)
      } else if (objectFit === 'contain') {
        const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight)
        const renderW = img.naturalWidth * scale
        const renderH = img.naturalHeight * scale
        const offsetX = (width - renderW) / 2
        const offsetY = (height - renderH) / 2
        ctx.drawImage(img, offsetX, offsetY, renderW, renderH)
      } else {
        ctx.drawImage(img, 0, 0, width, height)
      }

      setLoaded(true)
    }

    loadTemplateImage(template)
      .then(img => {
        if (!isMounted) return
        if (!img) {
          setError(true)
          return
        }
        imgRef.current = img
        draw()
      })
      .catch(() => {
        if (isMounted) setError(true)
      })

    const ro = new ResizeObserver(() => {
      if (imgRef.current) {
        draw()
      }
    })

    if (containerRef.current) {
      ro.observe(containerRef.current)
    }

    return () => {
      isMounted = false
      ro.disconnect()
    }
  }, [template, objectFit])

  return (
    <div
      ref={containerRef}
      className={`template-canvas-container ${className}`}
      onContextMenu={e => { if (enableSecurity) e.preventDefault() }}
      onDragStart={e => { if (enableSecurity) e.preventDefault() }}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        aspectRatio: aspectRatio || undefined,
        overflow: 'hidden',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        background: '#0D091B',
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.25s ease',
        }}
      />

      {!loaded && !error && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, rgba(20, 15, 40, 0.9), rgba(10, 7, 22, 0.9))',
        }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ color: '#C8A951', fontSize: '1.25rem' }} />
        </div>
      )}

      {error && (
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#6B7280',
          fontSize: '0.8rem',
          padding: '1rem',
          textAlign: 'center',
        }}>
          <i className="fa-solid fa-image" style={{ fontSize: '1.5rem', marginBottom: '0.4rem', color: '#9CA3AF' }} />
          <span>Template Preview</span>
        </div>
      )}
    </div>
  )
}

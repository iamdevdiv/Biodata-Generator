import { useRef, useState, useEffect } from 'react'

/**
 * AutoMarquee component
 * When the child text/content exceeds its container width,
 * it automatically animates a smooth back-and-forth news ticker marquee.
 */
export default function AutoMarquee({ children, className = '', style = {}, speed = 25 }) {
  const containerRef = useRef(null)
  const contentRef = useRef(null)
  const [overflowDistance, setOverflowDistance] = useState(0)

  useEffect(() => {
    const checkOverflow = () => {
      if (containerRef.current && contentRef.current) {
        const diff = contentRef.current.scrollWidth - containerRef.current.clientWidth
        setOverflowDistance(diff > 2 ? diff : 0)
      }
    }

    checkOverflow()
    const timer = setTimeout(checkOverflow, 120)
    window.addEventListener('resize', checkOverflow)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', checkOverflow)
    }
  }, [children])

  const duration = Math.max(3.5, Math.min(10, (overflowDistance / speed) * 2.5 + 2))

  return (
    <div
      ref={containerRef}
      className={`auto-marquee-container ${className}`}
      style={{
        overflow: 'hidden',
        whiteSpace: 'nowrap',
        width: '100%',
        maxWidth: '100%',
        position: 'relative',
        display: 'block',
        ...style,
      }}
    >
      <span
        ref={contentRef}
        className={overflowDistance > 0 ? 'auto-marquee-track' : ''}
        style={{
          display: 'inline-block',
          whiteSpace: 'nowrap',
          ...(overflowDistance > 0
            ? {
                animation: `marqueeTickerScroll ${duration}s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite alternate`,
                '--marquee-dist': `-${overflowDistance + 4}px`,
              }
            : {}),
        }}
      >
        {children}
      </span>
    </div>
  )
}

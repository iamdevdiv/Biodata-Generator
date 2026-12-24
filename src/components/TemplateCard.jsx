import { useState } from 'react'
import { Link } from 'react-router-dom'
import BiodataPreview from './BiodataPreview'
import TemplateCanvas from './TemplateCanvas'

export default function TemplateCard({ template, onSelect, isSelected = false, showSample = true, formData = null }) {
  const { name, description, thumbnail, isPremium, price, tags } = template
  const [actionHovered, setActionHovered] = useState(false)

  return (
    <div
      onClick={(e) => onSelect && onSelect(template, e.currentTarget)}
      style={{
        position: 'relative',
        background: 'rgba(19, 15, 42, 0.8)',
        border: isSelected
          ? '2px solid #C8A951'
          : '1px solid rgba(200, 169, 81, 0.15)',
        borderRadius: '1rem',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        cursor: 'default',
        boxShadow: isSelected
          ? '0 0 0 4px rgba(200, 169, 81, 0.12), 0 12px 40px rgba(0,0,0,0.4)'
          : '0 4px 20px rgba(0,0,0,0.3)',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = 'translateY(-4px)'
        if (!isSelected) e.currentTarget.style.borderColor = 'rgba(200,169,81,0.4)'
        e.currentTarget.style.boxShadow = '0 16px 40px rgba(0,0,0,0.5)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.borderColor = isSelected ? '#C8A951' : 'rgba(200,169,81,0.15)'
        e.currentTarget.style.boxShadow = isSelected
          ? '0 0 0 4px rgba(200,169,81,0.12), 0 12px 40px rgba(0,0,0,0.4)'
          : '0 4px 20px rgba(0,0,0,0.3)'
      }}
    >
      {/* Template preview with sample data */}
      <div style={{ position: 'relative', aspectRatio: '210/297', overflow: 'hidden', background: '#0A0512' }}>
        <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }}>
          {showSample ? (
            <BiodataPreview
              template={template}
              formData={formData}
              useSampleData={!formData || true}
              isWatermarked={false}
              enableSecurity={false}
            />
          ) : (
            <TemplateCanvas
              template={template}
              style={{ width: '100%', height: '100%' }}
            />
          )}
        </div>

        {/* Top badges */}
        <div style={{
          position: 'absolute', top: '0.75rem', left: '0.75rem',
          display: 'flex', gap: '0.375rem',
        }}>
          {isPremium ? (
            <span className="badge-gold">
              <i className="fa-solid fa-crown" style={{ fontSize: '0.625rem' }} /> Premium
            </span>
          ) : (
            <span className="badge-free">
              <i className="fa-solid fa-check" style={{ fontSize: '0.625rem' }} /> Free
            </span>
          )}
        </div>

        {/* Selected checkmark */}
        {isSelected && (
          <div style={{
            position: 'absolute', top: '0.75rem', right: '0.75rem',
            width: '28px', height: '28px',
            background: '#C8A951', borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(200,169,81,0.5)',
          }}>
            <i className="fa-solid fa-check" style={{ fontSize: '0.75rem', color: '#0A0615' }} />
          </div>
        )}
      </div>

      {/* Card info */}
      <div style={{ padding: '1rem' }}>
        <div style={{
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', marginBottom: '0.375rem',
        }}>
          <h3 style={{
            fontFamily: 'var(--font-family-display)',
            fontWeight: 600, fontSize: '1rem', color: '#F1EFE7',
          }}>
            {name}
          </h3>
          <span style={{
            fontFamily: 'var(--font-family-display)',
            fontWeight: 700, fontSize: '0.9375rem',
            color: isPremium ? '#C8A951' : '#34D399',
          }}>
            {isPremium ? `₹${price}` : 'Free'}
          </span>
        </div>

        <p style={{ color: '#6B7280', fontSize: '0.8125rem', lineHeight: 1.5, marginBottom: '0.75rem' }}>
          {description}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
          {tags.map((tag) => (
            <span key={tag} style={{
              padding: '0.15rem 0.5rem',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '999px',
              fontSize: '0.6875rem', color: '#6B7280',
              textTransform: 'capitalize',
            }}>
              {tag}
            </span>
          ))}
        </div>

        {/* Single clear action */}
        <div
          onMouseEnter={() => setActionHovered(true)}
          onMouseLeave={() => setActionHovered(false)}
          style={{
            marginTop: '0.875rem',
            padding: '0.625rem 0',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: '0.375rem',
            color: isSelected
              ? '#C8A951'
              : (actionHovered ? '#C8A951' : '#6B7280'),
            background: !isSelected && actionHovered ? 'rgba(200, 169, 81, 0.09)' : 'transparent',
            borderRadius: '0.375rem',
            fontSize: '0.8125rem', fontWeight: 600,
            fontFamily: 'var(--font-family-sans)',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          {isSelected ? (
            <>
              <i className="fa-solid fa-circle-check" style={{ color: '#C8A951' }} />
              Selected
            </>
          ) : (
            <>
              <i
                className="fa-regular fa-hand-pointer"
                style={{
                  color: actionHovered ? '#C8A951' : '#6B7280',
                  transform: actionHovered ? 'scale(1.1)' : 'scale(1)',
                  transition: 'all 0.2s ease',
                }}
              />
              <span style={{ transition: 'color 0.2s ease' }}>Click to select</span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

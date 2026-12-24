import { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useBiodataForm from '../hooks/useBiodataForm'
import useLocalStorage from '../hooks/useLocalStorage'
import useToast from '../hooks/useToast'
import StepIndicator from '../components/StepIndicator'
import GodIconSelector from '../components/GodIconSelector'
import TemplateCard from '../components/TemplateCard'
import ConfirmModal from '../components/ConfirmModal'
import { isValidEmail, isValidMobile } from '../utils/validation'
import {
  RASHI_OPTIONS, NAKSHATRA_OPTIONS, GOTRA_OPTIONS,
  HEIGHT_OPTIONS, COMPLEXION_OPTIONS, MARITAL_STATUS_OPTIONS,
  BLOOD_GROUP_OPTIONS, DAY_OPTIONS, MONTH_OPTIONS, YEAR_OPTIONS,
} from '../data/formFields'
import useTemplates from '../hooks/useTemplates'
import usePublicSettings from '../hooks/usePublicSettings'
import SEO from '../components/SEO'

// ─── Reusable field wrappers ────────────────────────────
function Field({ label, required, hint, children }) {
  return (
    <div>
      <label className="form-label">
        {label} {required && <span style={{ color: '#C92444' }}>*</span>}
      </label>
      {children}
      {hint && <p style={{ color: '#4B5563', fontSize: '0.8rem', marginTop: '0.3rem' }}>{hint}</p>}
    </div>
  )
}

function TextInput({ value, onChange, placeholder, type = 'text' }) {
  return (
    <input
      className="form-input" type={type}
      value={value} onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder} autoComplete="off"
    />
  )
}

function SelectInput({ value, onChange, options, placeholder }) {
  return (
    <select className="form-select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder || '— Select —'}</option>
      {options.map((opt) =>
        typeof opt === 'object'
          ? <option key={opt.value} value={opt.value}>{opt.label}</option>
          : <option key={opt} value={opt}>{opt}</option>
      )}
    </select>
  )
}

function DatalistInput({ value, onChange, placeholder, list, listId }) {
  return (
    <>
      <input
        className="form-input" type="text"
        value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder} list={listId} autoComplete="off"
      />
      <datalist id={listId}>
        {list.map((item) => <option key={item} value={item} />)}
      </datalist>
    </>
  )
}

function TextareaInput({ value, onChange, placeholder, rows = 3 }) {
  return (
    <textarea
      className="form-input"
      value={value} onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder} rows={rows}
      style={{ resize: 'vertical' }}
    />
  )
}

// ─── Step 1: Spiritual ─────────────────────────────────
function Step1Spiritual({ formData, updateField }) {
  const [showGodSelector, setShowGodSelector] = useState(false)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem' }}>
      <div>
        <h2 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.25rem', color: '#F1EFE7', marginBottom: '0.375rem' }}>
          <i className="fa-solid fa-om" style={{ color: '#C8A951', marginRight: '0.625rem' }} />
          Spiritual Details
        </h2>
        <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>
          These appear at the top of your biodata. All fields here are optional.
        </p>
      </div>

      <Field label="Deity / Mangalacharan" hint="e.g. ॥ Shree Ganeshay Namah ॥ — leave blank to skip">
        <div style={{ display: 'flex', gap: '0.625rem' }}>
          <input
            className="form-input"
            value={formData.godName}
            onChange={(e) => updateField('godName', e.target.value)}
            placeholder="e.g. ॥ Shree Ganeshay Namah ॥"
            style={{ flex: 1 }}
          />
          {formData.godName && (
            <button type="button" className="btn-ghost" onClick={() => updateField('godName', '')} style={{ flexShrink: 0 }}>
              <i className="fa-solid fa-xmark" />
            </button>
          )}
        </div>
      </Field>

      <Field label="Deity Icon">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {formData.godIcon ? (
            <img
              src={formData.godIcon} alt="Selected deity"
              style={{
                width: '60px', height: '60px', objectFit: 'contain',
                background: 'rgba(255,255,255,0.05)', borderRadius: '0.625rem',
                border: '1px solid rgba(200,169,81,0.3)', padding: '4px',
              }}
              onError={e => e.target.style.display = 'none'}
            />
          ) : (
            <div style={{
              width: '60px', height: '60px',
              background: 'rgba(255,255,255,0.03)', borderRadius: '0.625rem',
              border: '1px dashed rgba(200,169,81,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#4B5563',
            }}>
              <i className="fa-solid fa-om" style={{ fontSize: '1.375rem' }} />
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn-outline" style={{ padding: '0.5rem 0.875rem', fontSize: '0.875rem' }}
              onClick={() => setShowGodSelector(true)}>
              {formData.godIcon ? 'Change' : 'Choose Icon'}
            </button>
            {formData.godIcon && (
              <button type="button" className="btn-ghost" style={{ padding: '0.5rem 0.875rem', fontSize: '0.875rem' }}
                onClick={() => updateField('godIcon', null)}>
                Remove
              </button>
            )}
          </div>
        </div>
        <p style={{ color: '#4B5563', fontSize: '0.8rem', marginTop: '0.4rem' }}>
          Choose a deity icon from Hindu, Muslim, Buddhist, Jain, Christian, or Sikh collections.
        </p>
      </Field>

      {showGodSelector && (
        <GodIconSelector
          currentIcon={formData.godIcon} currentName={formData.godName}
          onSelectIcon={(v) => updateField('godIcon', v)}
          onSelectName={(v) => updateField('godName', v)}
          onClose={() => setShowGodSelector(false)}
        />
      )}
    </div>
  )
}

// ─── Step 2: Personal ──────────────────────────────────
function Step2Personal({ formData, updateField }) {
  const photoRef = useRef(null)

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => updateField('photo', ev.target.result)
    reader.readAsDataURL(file)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
      <div>
        <h2 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.25rem', color: '#F1EFE7', marginBottom: '0.375rem' }}>
          <i className="fa-solid fa-user" style={{ color: '#C8A951', marginRight: '0.625rem' }} />
          Personal Details
        </h2>
        <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>
          Fill in as much or as little as you like. Blank fields don't appear in the final biodata.
        </p>
      </div>

      {/* Photo upload */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '1rem',
        padding: '1.125rem',
        background: 'rgba(255,255,255,0.02)',
        border: '1px solid rgba(200,169,81,0.12)',
        borderRadius: '0.75rem',
      }}>
        {formData.photo ? (
          <img src={formData.photo} alt="Profile"
            style={{ width: '72px', height: '88px', objectFit: 'cover', borderRadius: '8px', border: '2px solid rgba(200,169,81,0.35)' }} />
        ) : (
          <div style={{
            width: '72px', height: '88px',
            background: 'rgba(255,255,255,0.04)', borderRadius: '8px',
            border: '1px dashed rgba(200,169,81,0.2)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: '0.25rem', color: '#4B5563',
          }}>
            <i className="fa-solid fa-camera" style={{ fontSize: '1.375rem' }} />
            <span style={{ fontSize: '0.5625rem', textAlign: 'center' }}>No photo</span>
          </div>
        )}
        <div>
          <p style={{ fontFamily: 'var(--font-family-display)', fontWeight: 600, color: '#F1EFE7', fontSize: '0.9375rem', marginBottom: '0.25rem' }}>
            Profile Photo <span style={{ color: '#6B7280', fontWeight: 400, fontSize: '0.8125rem' }}>(optional)</span>
          </p>
          <p style={{ color: '#6B7280', fontSize: '0.8125rem', marginBottom: '0.625rem' }}>
            Gets placed in the photo area of your chosen template.
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn-outline" style={{ padding: '0.4rem 0.875rem', fontSize: '0.8125rem' }}
              onClick={() => photoRef.current?.click()}>
              <i className="fa-solid fa-upload" style={{ fontSize: '0.75rem' }} />
              {formData.photo ? 'Change' : 'Upload'}
            </button>
            {formData.photo && (
              <button type="button" className="btn-ghost" style={{ padding: '0.4rem 0.875rem', fontSize: '0.8125rem' }}
                onClick={() => updateField('photo', null)}>
                Remove
              </button>
            )}
          </div>
          <input ref={photoRef} type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
        </div>
      </div>

      <Field label="Full Name" required>
        <TextInput value={formData.name} onChange={v => updateField('name', v)} placeholder="e.g. Priya Sharma" />
      </Field>

      <Field label="Date of Birth">
        <div className="form-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1.25fr', gap: '0.625rem' }}>
          <SelectInput value={formData.dobDay} onChange={v => updateField('dobDay', v)} options={DAY_OPTIONS} placeholder="Day" />
          <SelectInput value={formData.dobMonth} onChange={v => updateField('dobMonth', v)} options={MONTH_OPTIONS} placeholder="Month" />
          <SelectInput value={formData.dobYear} onChange={v => updateField('dobYear', v)} options={YEAR_OPTIONS} placeholder="Year" />
        </div>
      </Field>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Field label="Time of Birth">
          <TextInput value={formData.timeOfBirth} onChange={v => updateField('timeOfBirth', v)} placeholder="e.g. 10:30 AM" />
        </Field>
        <Field label="Place of Birth">
          <TextInput value={formData.placeOfBirth} onChange={v => updateField('placeOfBirth', v)} placeholder="e.g. Mumbai, Maharashtra" />
        </Field>
      </div>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Field label="Religion">
          <TextInput value={formData.religion} onChange={v => updateField('religion', v)} placeholder="e.g. Hindu" />
        </Field>
        <Field label="Caste">
          <TextInput value={formData.caste} onChange={v => updateField('caste', v)} placeholder="e.g. Brahmin" />
        </Field>
      </div>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Field label="Mother Tongue">
          <TextInput value={formData.motherTongue} onChange={v => updateField('motherTongue', v)} placeholder="e.g. Marathi" />
        </Field>
        <Field label="Gotra">
          <DatalistInput value={formData.gotra} onChange={v => updateField('gotra', v)} placeholder="e.g. Kashyapa" list={GOTRA_OPTIONS} listId="gotra-list" />
        </Field>
      </div>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Field label="Nakshatra">
          <DatalistInput value={formData.nakshatra} onChange={v => updateField('nakshatra', v)} placeholder="e.g. Rohini" list={NAKSHATRA_OPTIONS} listId="nakshatra-list" />
        </Field>
        <Field label="Rashi">
          <DatalistInput value={formData.rashi} onChange={v => updateField('rashi', v)} placeholder="e.g. Aries (Mesha)" list={RASHI_OPTIONS} listId="rashi-list" />
        </Field>
      </div>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Field label="Marital Status">
          <DatalistInput value={formData.maritalStatus} onChange={v => updateField('maritalStatus', v)} placeholder="e.g. Never Married" list={MARITAL_STATUS_OPTIONS} listId="marital-list" />
        </Field>
        <Field label="Complexion">
          <DatalistInput value={formData.complexion} onChange={v => updateField('complexion', v)} placeholder="e.g. Fair" list={COMPLEXION_OPTIONS} listId="complexion-list" />
        </Field>
      </div>

      <div className="form-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.875rem' }}>
        <Field label="Height">
          <DatalistInput value={formData.height} onChange={v => updateField('height', v)} placeholder="e.g. 5 ft. 6 in." list={HEIGHT_OPTIONS} listId="height-list" />
        </Field>
        <Field label="Weight">
          <TextInput value={formData.weight} onChange={v => updateField('weight', v)} placeholder="e.g. 58 kg" />
        </Field>
        <Field label="Blood Group">
          <DatalistInput value={formData.bloodGroup} onChange={v => updateField('bloodGroup', v)} placeholder="e.g. B+" list={BLOOD_GROUP_OPTIONS} listId="blood-list" />
        </Field>
      </div>

      <Field label="Higher Education">
        <TextInput value={formData.higherEducation} onChange={v => updateField('higherEducation', v)} placeholder="e.g. B.Tech in Computer Science" />
      </Field>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Field label="Job / Occupation">
          <TextInput value={formData.occupation} onChange={v => updateField('occupation', v)} placeholder="e.g. Software Engineer at TCS" />
        </Field>
        <Field label="Salary / Income">
          <TextInput value={formData.salary} onChange={v => updateField('salary', v)} placeholder="e.g. ₹8 LPA" />
        </Field>
      </div>
    </div>
  )
}

// ─── Step 3: Family ────────────────────────────────────
function Step3Family({ formData, updateField }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
      <div>
        <h2 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.25rem', color: '#F1EFE7', marginBottom: '0.375rem' }}>
          <i className="fa-solid fa-users" style={{ color: '#C8A951', marginRight: '0.625rem' }} />
          Family Details
        </h2>
        <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>Blank fields won't appear in the biodata.</p>
      </div>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Field label="Father's Name">
          <TextInput value={formData.fatherName} onChange={v => updateField('fatherName', v)} placeholder="e.g. Ramesh Sharma" />
        </Field>
        <Field label="Father's Occupation">
          <TextInput value={formData.fatherOccupation} onChange={v => updateField('fatherOccupation', v)} placeholder="e.g. Retired Government Officer" />
        </Field>
      </div>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Field label="Mother's Name">
          <TextInput value={formData.motherName} onChange={v => updateField('motherName', v)} placeholder="e.g. Sunita Sharma" />
        </Field>
        <Field label="Mother's Occupation">
          <TextInput value={formData.motherOccupation} onChange={v => updateField('motherOccupation', v)} placeholder="e.g. Homemaker" />
        </Field>
      </div>

      <Field label="Brothers">
        <TextareaInput value={formData.brothers} onChange={v => updateField('brothers', v)} placeholder="e.g. 1 Elder Brother (Married, works as Engineer)" rows={2} />
      </Field>

      <Field label="Sisters">
        <TextareaInput value={formData.sisters} onChange={v => updateField('sisters', v)} placeholder="e.g. 1 Younger Sister (Pursuing MBBS)" rows={2} />
      </Field>

      <Field label="Uncle / Mama">
        <TextInput value={formData.uncle} onChange={v => updateField('uncle', v)} placeholder="e.g. Suresh Patel (Business, Ahmedabad)" />
      </Field>

      <Field label="Other Relatives">
        <TextareaInput value={formData.relatives} onChange={v => updateField('relatives', v)} placeholder="e.g. Paternal uncle is a Retired IAS Officer" rows={2} />
      </Field>
    </div>
  )
}

// ─── Step 4: Contact ───────────────────────────────────
function Step4Contact({ formData, updateField }) {
  const { dataRetentionDays } = usePublicSettings()

  const sanitizePhone = (val) => val.replace(/[^0-9+\s\-()]/g, '')

  const mobileError = formData.mobile && !isValidMobile(formData.mobile)
    ? 'Please enter a valid mobile number'
    : null
  const whatsappError = formData.whatsapp && !isValidMobile(formData.whatsapp)
    ? 'Please enter a valid WhatsApp number'
    : null
  const emailError = formData.email && !isValidEmail(formData.email)
    ? 'Please enter a valid email address (e.g. yourname@email.com)'
    : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
      <div>
        <h2 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.25rem', color: '#F1EFE7', marginBottom: '0.375rem' }}>
          <i className="fa-solid fa-phone" style={{ color: '#C8A951', marginRight: '0.625rem' }} />
          Contact Details
        </h2>
        <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>
          This information appears at the bottom of your biodata. All fields here are optional.
        </p>
      </div>

      <div className="form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div>
          <Field label="Mobile Number">
            <TextInput
              value={formData.mobile}
              onChange={v => updateField('mobile', sanitizePhone(v))}
              placeholder="+91 98765 43210"
              type="tel"
            />
          </Field>
          {mobileError && (
            <p style={{ color: '#F87171', fontSize: '0.78rem', marginTop: '0.3rem' }}>
              <i className="fa-solid fa-circle-exclamation" style={{ marginRight: '0.25rem' }} />
              {mobileError}
            </p>
          )}
        </div>
        <div>
          <Field label="WhatsApp Number">
            <TextInput
              value={formData.whatsapp}
              onChange={v => updateField('whatsapp', sanitizePhone(v))}
              placeholder="+91 98765 43210"
              type="tel"
            />
          </Field>
          {whatsappError && (
            <p style={{ color: '#F87171', fontSize: '0.78rem', marginTop: '0.3rem' }}>
              <i className="fa-solid fa-circle-exclamation" style={{ marginRight: '0.25rem' }} />
              {whatsappError}
            </p>
          )}
        </div>
      </div>

      <div>
        <Field label="Email Address">
          <TextInput value={formData.email} onChange={v => updateField('email', v)} placeholder="your@email.com" type="email" />
        </Field>
        {emailError && (
          <p style={{ color: '#F87171', fontSize: '0.78rem', marginTop: '0.3rem' }}>
            <i className="fa-solid fa-circle-exclamation" style={{ marginRight: '0.25rem' }} />
            {emailError}
          </p>
        )}
      </div>

      <Field label="Address">
        <TextareaInput value={formData.address} onChange={v => updateField('address', v)} placeholder="Full address with city and PIN code" rows={3} />
      </Field>

      <div style={{
        padding: '0.875rem 1rem',
        background: 'rgba(200,169,81,0.05)',
        border: '1px solid rgba(200,169,81,0.18)',
        borderRadius: '0.625rem',
        display: 'flex', alignItems: 'flex-start', gap: '0.625rem',
      }}>
        <i className="fa-solid fa-lock" style={{ color: '#C8A951', marginTop: '2px', flexShrink: 0 }} />
        <p style={{ color: '#9CA3AF', fontSize: '0.8125rem', lineHeight: 1.65 }}>
          Your contact information is only included in the biodata you create. We don't share or sell your data. Everything is deleted after {dataRetentionDays} days.
        </p>
      </div>
    </div>
  )
}

// ─── Step 5: Template ──────────────────────────────────
function Step5Template({ formData, onSelectTemplate, onPreview, topBtnRef }) {
  const { templates, getTemplate } = useTemplates()
  const [filter, setFilter] = useState('All')

  const freeCount = templates.filter(t => !t.isPremium).length
  const premiumCount = templates.filter(t => t.isPremium).length
  const hasMixedTiers = freeCount > 0 && premiumCount > 0
  const activeFilter = hasMixedTiers ? filter : 'All'

  const filtered = templates.filter(t => {
    if (activeFilter === 'Free') return !t.isPremium
    if (activeFilter === 'Premium') return t.isPremium
    return true
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-family-display)', fontWeight: 700, fontSize: '1.25rem', color: '#F1EFE7', marginBottom: '0.375rem' }}>
            <i className="fa-solid fa-palette" style={{ color: '#C8A951', marginRight: '0.625rem' }} />
            Choose a Template
          </h2>
          <p style={{ color: '#6B7280', fontSize: '0.9rem' }}>Click a template to select it. You can change this any time before payment.</p>
        </div>

        {/* Top Preview Biodata Button */}
        <button
          type="button"
          ref={topBtnRef}
          onClick={onPreview}
          className="btn-primary"
          style={{
            padding: '0.7rem 1.6rem',
            opacity: !formData.selectedTemplateId ? 0.75 : 1,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            whiteSpace: 'nowrap',
          }}
        >
          Preview Biodata <i className="fa-solid fa-arrow-right icon-sm" />
        </button>
      </div>

      {/* Filter (only when both free and premium templates exist) */}
      {hasMixedTiers && (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['All', 'Free', 'Premium'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '0.375rem 0.875rem', borderRadius: '999px', fontSize: '0.875rem',
              border: `1px solid ${activeFilter === f ? 'rgba(200,169,81,0.5)' : 'rgba(255,255,255,0.08)'}`,
              background: activeFilter === f ? 'rgba(200,169,81,0.1)' : 'transparent',
              color: activeFilter === f ? '#C8A951' : '#6B7280',
              fontFamily: 'var(--font-family-sans)', fontWeight: 500,
              cursor: 'pointer', transition: 'all 0.2s',
            }}>
              {f}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '1rem' }}>
        {filtered.map(t => (
          <TemplateCard
            key={t.id} template={t}
            isSelected={formData.selectedTemplateId === t.id}
            onSelect={(_, cardEl) => onSelectTemplate(t.id, cardEl)}
          />
        ))}
      </div>

      {formData.selectedTemplateId ? (
        <div style={{
          padding: '0.875rem 1.125rem',
          background: 'rgba(16,185,129,0.07)',
          border: '1px solid rgba(16,185,129,0.2)',
          borderRadius: '0.625rem',
          display: 'flex', alignItems: 'center', gap: '0.625rem',
        }}>
          <i className="fa-solid fa-circle-check" style={{ color: '#34D399', flexShrink: 0 }} />
          <span style={{ color: '#34D399', fontWeight: 600, fontSize: '0.9rem' }}>
            {getTemplate(formData.selectedTemplateId)?.name || 'Template'} selected. Click "Preview Biodata" to continue.
          </span>
        </div>
      ) : (
        <div style={{
          padding: '0.875rem 1.125rem',
          background: 'rgba(200,169,81,0.07)',
          border: '1px dashed rgba(200,169,81,0.35)',
          borderRadius: '0.625rem',
          display: 'flex', alignItems: 'center', gap: '0.75rem',
        }}>
          <i className="fa-solid fa-hand-pointer" style={{ color: '#C8A951', fontSize: '1rem', flexShrink: 0 }} />
          <span style={{ color: '#D1D5DB', fontSize: '0.875rem' }}>
            <strong style={{ color: '#F1EFE7' }}>Template selection required:</strong> Please click on any template above to select it before previewing.
          </span>
        </div>
      )}
    </div>
  )
}

// ─── Main page ──────────────────────────────────────────
export default function CreateBiodataPage() {
  const { formData, updateField, resetForm } = useBiodataForm()
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const topBtnRef = useRef(null)
  const bottomBtnRef = useRef(null)

  const initialStep = (() => {
    const s = parseInt(searchParams.get('step'))
    return (s >= 1 && s <= 5) ? s : 1
  })()
  const [step, setStep] = useState(initialStep)
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  // Smoothly scroll to the closest Preview Biodata button when a template is selected
  const handleSelectTemplate = (templateId, cardElement) => {
    updateField('selectedTemplateId', templateId)

    setTimeout(() => {
      if (topBtnRef.current && bottomBtnRef.current) {
        const topRect = topBtnRef.current.getBoundingClientRect()
        const bottomRect = bottomBtnRef.current.getBoundingClientRect()

        let refY = window.innerHeight / 2
        if (cardElement && typeof cardElement.getBoundingClientRect === 'function') {
          const cardRect = cardElement.getBoundingClientRect()
          refY = cardRect.top + cardRect.height / 2
        }

        const distToTop = Math.abs((topRect.top + topRect.height / 2) - refY)
        const distToBottom = Math.abs((bottomRect.top + bottomRect.height / 2) - refY)

        const targetBtn = distToTop < distToBottom ? topBtnRef.current : bottomBtnRef.current
        targetBtn.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }, 60)
  }

  // Sync step from URL parameter if changed externally
  useEffect(() => {
    const s = parseInt(searchParams.get('step'))
    if (s >= 1 && s <= 5 && s !== step) {
      setStep(s)
    }

    const templateParam = searchParams.get('template')
    const storedTemplate = localStorage.getItem('biodata_selected_template')
    const targetTemplateId = templateParam || storedTemplate
    if (targetTemplateId && formData.selectedTemplateId !== targetTemplateId) {
      updateField('selectedTemplateId', targetTemplateId)
    }
  }, [searchParams])

  const goToStep = (newStep) => {
    setStep(newStep)
    setSearchParams(prev => {
      const nextParams = new URLSearchParams(prev)
      nextParams.set('step', newStep.toString())
      return nextParams
    }, { replace: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const validateStep = (currentStepNum) => {
    if (currentStepNum === 2) {
      if (!formData.name || !formData.name.trim()) {
        toast.error('Please enter your Full Name to continue.')
        return false
      }
    }
    if (currentStepNum === 4) {
      if (formData.mobile && !isValidMobile(formData.mobile)) {
        toast.error('Please enter a valid mobile number.')
        return false
      }
      if (formData.whatsapp && !isValidMobile(formData.whatsapp)) {
        toast.error('Please enter a valid WhatsApp number.')
        return false
      }
      if (formData.email && !isValidEmail(formData.email)) {
        toast.error('Please enter a valid email address (e.g. yourname@email.com).')
        return false
      }
    }
    return true
  }

  const handleNext = () => {
    if (!validateStep(step)) return

    if (step < 5) {
      goToStep(step + 1)
    } else {
      if (!formData.name || !formData.name.trim()) {
        toast.error('Please enter your Full Name before previewing your biodata.')
        goToStep(2)
        return
      }
      if (!formData.selectedTemplateId) {
        toast.warning('Please select a template to preview your biodata.')
        return
      }
      navigate('/preview')
    }
  }

  const handlePrev = () => {
    if (step > 1) goToStep(step - 1)
  }

  const handleStepClick = (targetStep) => {
    // If user is trying to jump forward beyond Step 2 without filling name
    if (targetStep > 2 && (!formData.name || !formData.name.trim())) {
      toast.error('Please enter your Full Name before proceeding.')
      goToStep(2)
      return
    }
    if (step === 4 && targetStep > 4) {
      if (!validateStep(4)) return
    }
    goToStep(targetStep)
  }

  const handlePreviewDirect = () => {
    if (!formData.name || !formData.name.trim()) {
      toast.error('Please enter your Full Name before previewing your biodata.')
      goToStep(2)
      return
    }
    if (!formData.selectedTemplateId) {
      toast.warning('Please select a template before previewing your biodata.')
      goToStep(5)
      return
    }
    navigate('/preview')
  }

  const stepContent = {
    1: <Step1Spiritual formData={formData} updateField={updateField} />,
    2: <Step2Personal formData={formData} updateField={updateField} />,
    3: <Step3Family formData={formData} updateField={updateField} />,
    4: <Step4Contact formData={formData} updateField={updateField} />,
    5: (
      <Step5Template
        formData={formData}
        onSelectTemplate={handleSelectTemplate}
        onPreview={handleNext}
        topBtnRef={topBtnRef}
      />
    ),
  }

  const isTemplateReady = step !== 5 || Boolean(formData.selectedTemplateId)
  const hasName = Boolean(formData.name && formData.name.trim())

  return (
    <div style={{
      minHeight: '80vh',
      background: 'linear-gradient(180deg, rgba(155,27,48,0.06) 0%, var(--color-bg) 30%)',
      padding: '2.5rem 1.5rem 6rem',
    }}>
      <SEO
        title="Create Your Marriage Biodata Online in 5 Easy Steps"
        description="Fill your personal, family, and astrological details, pick a template, and generate high-quality PDF/JPG marriage biodata."
        canonicalUrl="https://biodata-generator-eight.vercel.app/create"
      />
      <div className="container-md">
        {/* Heading */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{
            fontFamily: 'var(--font-family-display)',
            fontWeight: 800, fontSize: 'clamp(1.375rem, 3vw, 2rem)',
            color: '#F1EFE7', marginBottom: '0.375rem',
          }}>
            Create Your Marriage Biodata
          </h1>
          <p style={{ color: '#6B7280', fontSize: '0.9375rem' }}>
            Step {step} of 5 — your progress is saved as you go
          </p>
        </div>

        {/* Step indicator */}
        <div className="step-indicator-scroll" style={{ marginBottom: '2.25rem' }}>
          <StepIndicator currentStep={step} onStepClick={handleStepClick} hasName={hasName} />
        </div>

        {/* Content card */}
        <div className="glass-card" style={{ padding: 'clamp(1.25rem, 3vw, 2.25rem)', minHeight: '380px' }}>
          {stepContent[step]}
        </div>

        {/* Navigation */}
        <div className="wizard-nav-bar">
          <div className="wizard-nav-left">
            {step > 1 && (
              <button onClick={handlePrev} className="btn-ghost" style={{ padding: '0.7rem 1.125rem' }}>
                <i className="fa-solid fa-arrow-left icon-sm" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              style={{
                padding: '0.7rem 1.125rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                background: 'rgba(239, 68, 68, 0.08)',
                border: '1px solid rgba(239, 68, 68, 0.28)',
                borderRadius: '0.625rem',
                color: '#EF4444',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.16)'
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)'
                e.currentTarget.style.transform = 'translateY(-1px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.08)'
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.28)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
              title="Reset all form data"
            >
              <i className="fa-solid fa-trash-can" style={{ fontSize: '0.8125rem' }} />
              Reset
            </button>
            {step < 5 && (
              <button
                type="button"
                onClick={handlePreviewDirect}
                className="btn-ghost"
                style={{
                  padding: '0.7rem 1.125rem',
                  fontSize: '0.875rem',
                  opacity: (!formData.name || !formData.name.trim()) ? 0.6 : 1,
                }}
              >
                <i className="fa-solid fa-eye icon-sm" />
                Preview
              </button>
            )}
          </div>

          <div className="wizard-nav-right">
            <button
              type="button"
              ref={bottomBtnRef}
              onClick={handleNext}
              className="btn-primary"
              style={{
                padding: '0.7rem 1.875rem',
                opacity: (!isTemplateReady || (step === 2 && (!formData.name || !formData.name.trim()))) ? 0.75 : 1,
              }}
            >
              {step === 5 ? (
                <>Preview Biodata <i className="fa-solid fa-arrow-right icon-sm" /></>
              ) : (
                <>Next <i className="fa-solid fa-arrow-right icon-sm" /></>
              )}
            </button>
          </div>
        </div>

      </div>

      {/* Reusable Reset Confirmation Modal */}
      <ConfirmModal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        onConfirm={() => {
          resetForm()
          setShowResetConfirm(false)
          setStep(1)
        }}
        title="Reset Biodata Form?"
        message="Are you sure you want to clear all entered details? This will reset all fields and start over."
        confirmText="Yes, Reset Everything"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  )
}

import useLocalStorage from './useLocalStorage'
import { INITIAL_FORM_STATE } from '../data/formFields'

const STORAGE_KEY = 'biodata_form_data'

/**
 * Central form state manager for the biodata form.
 * All data is automatically persisted to localStorage.
 */
function useBiodataForm() {
  const [formData, setFormData] = useLocalStorage(STORAGE_KEY, () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      const base = saved ? JSON.parse(saved) : INITIAL_FORM_STATE
      const selectedTmpl = localStorage.getItem('biodata_selected_template')
      if (selectedTmpl && (!base.selectedTemplateId || base.selectedTemplateId !== selectedTmpl)) {
        return { ...base, selectedTemplateId: selectedTmpl }
      }
      return base
    } catch {
      return INITIAL_FORM_STATE
    }
  })

  /** Update a single field */
  const updateField = (field, value) => {
    if (field === 'selectedTemplateId' && value) {
      try {
        localStorage.setItem('biodata_selected_template', value)
      } catch { /* storage fallback */ }
    }
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  /** Update multiple fields at once */
  const updateFields = (updates) => {
    if (updates.selectedTemplateId) {
      try {
        localStorage.setItem('biodata_selected_template', updates.selectedTemplateId)
      } catch { /* storage fallback */ }
    }
    setFormData((prev) => ({ ...prev, ...updates }))
  }

  /** Reset all form data to initial state */
  const resetForm = () => {
    try {
      localStorage.removeItem('biodata_selected_template')
    } catch { /* storage fallback */ }
    setFormData(INITIAL_FORM_STATE)
  }

  /** Get formatted date of birth string */
  const getFormattedDOB = () => {
    const { dobDay, dobMonth, dobYear } = formData
    if (!dobDay && !dobMonth && !dobYear) return ''
    const parts = [
      dobDay || 'DD',
      dobMonth || 'MM',
      dobYear || 'YYYY',
    ]
    return parts.join(' / ')
  }

  /**
   * Get all non-empty biodata fields as an ordered array for rendering.
   * Returns [{ label, value }] — blank fields are excluded.
   */
  const getBiodataFields = () => {
    const dob = getFormattedDOB()
    const d = formData

    const PERSONAL = [
      { label: 'Name',              value: d.name },
      { label: 'Date of Birth',     value: dob },
      { label: 'Time of Birth',     value: d.timeOfBirth },
      { label: 'Place of Birth',    value: d.placeOfBirth },
      { label: 'Religion',          value: d.religion },
      { label: 'Caste',             value: d.caste },
      { label: 'Mother Tongue',     value: d.motherTongue },
      { label: 'Gotra',             value: d.gotra },
      { label: 'Nakshatra',         value: d.nakshatra },
      { label: 'Rashi',             value: d.rashi },
      { label: 'Marital Status',    value: d.maritalStatus },
      { label: 'Complexion',        value: d.complexion },
      { label: 'Height',            value: d.height },
      { label: 'Weight',            value: d.weight },
      { label: 'Blood Group',       value: d.bloodGroup },
      { label: 'Higher Education',  value: d.higherEducation },
      { label: 'Job / Occupation',  value: d.occupation },
      { label: 'Salary / Income',   value: d.salary },
    ]

    const FAMILY = [
      { label: "Father's Name",       value: d.fatherName },
      { label: "Father's Occupation", value: d.fatherOccupation },
      { label: "Mother's Name",       value: d.motherName },
      { label: "Mother's Occupation", value: d.motherOccupation },
      { label: 'Brothers',            value: d.brothers },
      { label: 'Sisters',             value: d.sisters },
      { label: 'Uncle',               value: d.uncle },
      { label: 'Relatives',           value: d.relatives },
    ]

    const CONTACT = [
      { label: 'Mobile',     value: d.mobile },
      { label: 'WhatsApp',   value: d.whatsapp },
      { label: 'Email',      value: d.email },
      { label: 'Address',    value: d.address },
    ]

    const filter = (arr) => arr.filter((f) => f.value && f.value.toString().trim())

    return {
      personal: filter(PERSONAL),
      family:   filter(FAMILY),
      contact:  filter(CONTACT),
    }
  }

  /** Check if minimum required fields are filled */
  const isMinimallyFilled = () => {
    return Boolean(formData.name)
  }

  return {
    formData,
    updateField,
    updateFields,
    resetForm,
    getBiodataFields,
    getFormattedDOB,
    isMinimallyFilled,
  }
}

export default useBiodataForm

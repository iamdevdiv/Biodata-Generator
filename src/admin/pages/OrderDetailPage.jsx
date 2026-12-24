import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../context/AdminAuthContext'
import AdminLayout from '../components/AdminLayout'
import LayoutEditor from '../../components/LayoutEditor'
import GodIconSelector from '../../components/GodIconSelector'
import useTemplates from '../../hooks/useTemplates'
import useToast from '../../hooks/useToast'
import { normalizeTemplate } from '../../services/templates'
import {
  DAY_OPTIONS,
  MONTH_OPTIONS,
  YEAR_OPTIONS,
  GOTRA_OPTIONS,
  NAKSHATRA_OPTIONS,
  RASHI_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  COMPLEXION_OPTIONS,
  HEIGHT_OPTIONS,
  BLOOD_GROUP_OPTIONS,
} from '../../data/formFields'
import { isValidEmail, isValidMobile, normalizeMobile } from '../../utils/validation'

const STATUS_FLOW = ['pending', 'processing', 'delivered']
const STATUS_COLOR = {
  pending: '#F59E0B',
  processing: '#C8A951',
  delivered: '#34D399',
  rejected: '#F87171',
}

function formatTitleCase(str) {
  if (str === null || str === undefined || str === '') return '—'
  if (typeof str !== 'string') return String(str)
  const specialMap = {
    test: 'Test Mode (Instant)',
    manual: 'Manual UPI',
    razorpay: 'Razorpay',
    pending: 'Pending',
    processing: 'Processing',
    delivered: 'Delivered',
    rejected: 'Rejected',
    paid: 'Paid',
    unpaid: 'Unpaid',
    verified: 'Verified',
    failed: 'Failed',
    pending_verification: 'Pending Verification',
  }
  const clean = str.trim().toLowerCase()
  if (specialMap[clean]) return specialMap[clean]

  return str
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const { apiCall, isSuperAdmin } = useAdminAuth()
  const { templates, getTemplate } = useTemplates()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [notes, setNotes] = useState('')
  const [showLayoutEditor, setShowLayoutEditor] = useState(false)
  const [showDataEditor, setShowDataEditor] = useState(false)
  const [editingForm, setEditingForm] = useState({})
  const [savingData, setSavingData] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [emailRecipient, setEmailRecipient] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    apiCall(`/orders/${id}`)
      .then((d) => {
        setOrder(d.order)
        setNotes(d.order.adminNotes || '')
      })
      .finally(() => setLoading(false))
  }, [id])

  async function handleDeleteOrder() {
    if (!order) return
    setDeleting(true)
    try {
      await apiCall(`/orders/${order._id}`, { method: 'DELETE' })
      toast.success(`Order ${order.orderId} deleted successfully!`)
      setShowDeleteModal(false)
      navigate('/admin/orders')
    } catch (err) {
      toast.error(err.message || 'Failed to delete order')
    } finally {
      setDeleting(false)
    }
  }

  async function handleSendEmail(targetEmail) {
    const emailToSend = (targetEmail || emailRecipient || order?.customerEmail || order?.formDataSnapshot?.email || '').trim()
    if (!emailToSend) {
      setEmailRecipient(order?.customerEmail || order?.formDataSnapshot?.email || '')
      setShowEmailModal(true)
      return
    }
    setSendingEmail(true)
    try {
      const d = await apiCall(`/orders/${order._id}/send-email`, {
        method: 'POST',
        body: JSON.stringify({ email: emailToSend }),
      })
      setOrder(d.order)
      toast.success(d.message || `Biodata email sent to ${emailToSend}!`)
      setShowEmailModal(false)
    } catch (err) {
      toast.error(err.message || 'Failed to send biodata email')
    } finally {
      setSendingEmail(false)
    }
  }

  function openEmailModal() {
    setEmailRecipient(order?.deliveryEmail || order?.customerEmail || order?.formDataSnapshot?.email || '')
    setShowEmailModal(true)
  }

  async function updateStatus(status) {
    setUpdating(true)
    try {
      const d = await apiCall(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, adminNotes: notes }),
      })
      setOrder(d.order)
      const successText = `Status updated to "${formatTitleCase(status)}"`
      toast.success(successText)
    } catch (e) {
      toast.error(e.message || 'Failed to update status')
    } finally {
      setUpdating(false)
    }
  }

  async function saveNotes() {
    setUpdating(true)
    try {
      const d = await apiCall(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: order.status, adminNotes: notes }),
      })
      setOrder(d.order)
      const successText = 'Admin notes saved successfully!'
      toast.success(successText)
    } catch (e) {
      toast.error(e.message || 'Failed to save admin notes')
    } finally {
      setUpdating(false)
    }
  }

  async function updatePaymentStatus(paymentStatus) {
    setUpdating(true)
    try {
      const d = await apiCall(`/orders/${id}/payment-status`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus }),
      })
      setOrder(d.order)
      const successText = `Payment status updated to "${formatTitleCase(paymentStatus)}"`
      toast.success(successText)
    } catch (e) {
      toast.error(e.message || 'Failed to update payment status')
    } finally {
      setUpdating(false)
    }
  }

  async function regenerate() {
    setUpdating(true)
    try {
      const d = await apiCall(`/orders/${id}/regenerate`, { method: 'POST' })
      setOrder(d.order)
      toast.success('Biodata regenerated successfully!')
    } catch (e) {
      toast.error(e.message || 'Failed to regenerate biodata')
    } finally {
      setUpdating(false)
    }
  }

  const openDataEditor = () => {
    const snap = order?.formDataSnapshot || {}
    let dobDay = snap.dobDay || ''
    let dobMonth = snap.dobMonth || ''
    let dobYear = snap.dobYear || ''
    if ((!dobDay || !dobMonth || !dobYear) && snap.dob && typeof snap.dob === 'string') {
      const parts = snap.dob.split(/[\/\-.\s]+/)
      if (parts.length >= 3) {
        dobDay = dobDay || parts[0].padStart(2, '0')
        dobMonth = dobMonth || parts[1].padStart(2, '0')
        dobYear = dobYear || parts[2]
      }
    }
    setEditingForm({ ...snap, dobDay, dobMonth, dobYear })
    setShowDataEditor(true)
  }

  async function handleSaveBiodata(updatedFormData) {
    setSavingData(true)
    try {
      const d = await apiCall(`/orders/${order._id}/data`, {
        method: 'PATCH',
        body: JSON.stringify({ formData: updatedFormData }),
      })
      setOrder(d.order)
      toast.success('Biodata information updated and files regenerated!')
      setShowDataEditor(false)
    } catch (err) {
      toast.error(err.message || 'Failed to update biodata information')
    } finally {
      setSavingData(false)
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: '#C8A951' }} />
        </div>
      </AdminLayout>
    )
  }

  if (!order) {
    return (
      <AdminLayout>
        <div style={{ padding: '2rem', textAlign: 'center', color: '#9CA3AF' }}>Order not found</div>
      </AdminLayout>
    )
  }

  const form = order.formDataSnapshot || {}
  const isDeleted = order.biodataDeleted
  const hasCustomLayout = order.customLayout && Object.keys(order.customLayout).length > 0

  // Resolve template name and normalized template object
  const rawTmpl = order.templateId
  const activeTemplate =
    normalizeTemplate(rawTmpl) ||
    getTemplate(rawTmpl?._id || rawTmpl?.sourceId || rawTmpl || order.templateName) ||
    templates[0]

  const templateName =
    order.templateName ||
    order.templateId?.name ||
    activeTemplate?.name ||
    'Royal Maroon'

  return (
    <AdminLayout>
      <div style={{ padding: '1.75rem 2rem', maxWidth: '1020px' }}>
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            marginBottom: '1.5rem',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button
              className="btn-ghost"
              onClick={() => navigate('/admin/orders')}
              style={{ padding: '0.4375rem 0.875rem', fontSize: '0.8125rem' }}
            >
              <i className="fa-solid fa-arrow-left" /> Back
            </button>
            <div>
              <h1
                style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 700,
                  fontSize: '1.25rem',
                  color: '#F1EFE7',
                  marginBottom: '0.125rem',
                }}
              >
                Order {order.orderId}
              </h1>
              <span
                style={{
                  fontSize: '0.8125rem',
                  padding: '0.1875rem 0.625rem',
                  borderRadius: '4px',
                  background: `${STATUS_COLOR[order.status]}1a`,
                  color: STATUS_COLOR[order.status],
                  fontWeight: 600,
                  textTransform: 'uppercase',
                }}
              >
                {formatTitleCase(order.status)}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {!isDeleted && (
              <>
                <button
                  className="btn-ghost"
                  onClick={openDataEditor}
                  style={{ borderColor: 'rgba(200,169,81,0.4)', color: '#F1EFE7', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                >
                  <i className="fa-solid fa-pen-to-square" style={{ color: '#C8A951' }} /> Edit Biodata
                </button>
                <button
                  className="btn-outline"
                  onClick={() => setShowLayoutEditor(true)}
                  style={{ borderColor: '#C8A951', color: '#C8A951', padding: '0.5rem 1rem', fontSize: '0.85rem' }}
                >
                  <i className="fa-solid fa-sliders" /> Adjust Order Layout
                </button>
              </>
            )}
            {isSuperAdmin && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setShowDeleteModal(true)}
                style={{
                  borderColor: 'rgba(248, 113, 113, 0.4)',
                  color: '#F87171',
                  padding: '0.5rem 1rem',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <i className="fa-solid fa-trash-can" /> Delete Order
              </button>
            )}
          </div>
        </div>

        <div className="order-detail-grid">
          {/* Left: order data */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', minWidth: 0 }}>
            {/* Customer */}
            <Section title="Customer Information">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <Row label="Customer Name" value={order.customerName} />
                <Row label="Phone Number" value={order.customerPhone} />
                <Row label="Email Address" value={order.customerEmail || '—'} fullWidth />
              </div>
            </Section>

            {/* Template & Layout Info */}
            <Section title="Template & Layout Details">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <Row label="Template Name" value={templateName} />
                <Row
                  label="Layout Source"
                  value={hasCustomLayout ? 'Custom Order Layout' : 'Template Defaults'}
                />
              </div>
            </Section>

            {/* Payment */}
            <Section
              title="Payment Details"
              action={
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    disabled={updating || order.paymentStatus === 'verified'}
                    onClick={() => updatePaymentStatus('verified')}
                    style={{
                      background: order.paymentStatus === 'verified' ? 'rgba(52,211,153,0.2)' : 'rgba(52,211,153,0.08)',
                      border: '1px solid rgba(52,211,153,0.4)',
                      color: '#34D399',
                      fontSize: '0.75rem',
                      padding: '0.25rem 0.6rem',
                      borderRadius: '4px',
                      cursor: order.paymentStatus === 'verified' ? 'default' : 'pointer',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}
                  >
                    <i className="fa-solid fa-check" /> Mark Verified
                  </button>
                  <button
                    type="button"
                    disabled={updating || order.paymentStatus === 'failed'}
                    onClick={() => updatePaymentStatus('failed')}
                    style={{
                      background: order.paymentStatus === 'failed' ? 'rgba(248,113,113,0.2)' : 'rgba(248,113,113,0.08)',
                      border: '1px solid rgba(248,113,113,0.4)',
                      color: '#F87171',
                      fontSize: '0.75rem',
                      padding: '0.25rem 0.6rem',
                      borderRadius: '4px',
                      cursor: order.paymentStatus === 'failed' ? 'default' : 'pointer',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}
                  >
                    <i className="fa-solid fa-xmark" /> Mark Failed
                  </button>
                </div>
              }
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <Row label="Payment Mode" value={formatTitleCase(order.paymentMode)} />
                <Row
                  label="Payment Status"
                  value={
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      color: order.paymentStatus === 'verified' ? '#34D399' : (order.paymentStatus === 'failed' ? '#F87171' : '#F59E0B'),
                      fontWeight: 600,
                    }}>
                      <i className={order.paymentStatus === 'verified' ? "fa-solid fa-circle-check" : (order.paymentStatus === 'failed' ? "fa-solid fa-circle-xmark" : "fa-solid fa-clock")} />
                      {formatTitleCase(order.paymentStatus)}
                    </span>
                  }
                />
                <Row label="Total Amount" value={`₹${order.amount}`} />
                {order.couponCode && (
                  <Row label="Coupon Applied" value={`${order.couponCode.toUpperCase()} (−₹${order.couponDiscount})`} />
                )}
                {order.referralCode && (
                  <Row label="Referral Applied" value={`${order.referralCode.toUpperCase()} (−₹${order.referralDiscount})`} />
                )}
                {order.razorpayPaymentId && (
                  <Row label="Razorpay ID" value={order.razorpayPaymentId} mono fullWidth />
                )}
              </div>
            </Section>

            {/* Screenshot */}
            {order.screenshotUrl && (
              <Section title="Payment Screenshot">
                <a href={order.screenshotUrl} target="_blank" rel="noreferrer">
                  <img
                    src={order.screenshotUrl}
                    alt="Payment screenshot"
                    style={{
                      maxWidth: '100%',
                      maxHeight: '340px',
                      objectFit: 'contain',
                      borderRadius: '0.5rem',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  />
                </a>
              </Section>
            )}

            {/* Form data */}
            <Section
              title="Biodata Information"
              action={
                !isDeleted && (
                  <button
                    onClick={openDataEditor}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#C8A951',
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <i className="fa-solid fa-pen" /> Edit Values
                  </button>
                )
              }
            >
              {isDeleted ? (
                <p style={{ color: '#F59E0B', fontSize: '0.875rem' }}>
                  <i className="fa-solid fa-triangle-exclamation" style={{ marginRight: '0.5rem' }} />
                  Form data has been deleted (retention period expired)
                </p>
              ) : Object.keys(form).length === 0 ? (
                <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>No form data available for this order.</p>
              ) : (
                <BiodataInfoView form={form} />
              )}
            </Section>
          </div>

          {/* Right: actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Payment Status Action Card */}
            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div style={{ fontFamily: 'var(--font-family-display)', fontWeight: 600, fontSize: '0.9375rem', color: '#F1EFE7' }}>
                  Payment Status
                </div>
                <span style={{
                  fontSize: '0.75rem',
                  padding: '0.15rem 0.5rem',
                  borderRadius: '4px',
                  fontWeight: 600,
                  background: order.paymentStatus === 'verified' ? 'rgba(52,211,153,0.15)' : (order.paymentStatus === 'failed' ? 'rgba(248,113,113,0.15)' : 'rgba(245,158,11,0.15)'),
                  color: order.paymentStatus === 'verified' ? '#34D399' : (order.paymentStatus === 'failed' ? '#F87171' : '#F59E0B'),
                }}>
                  {formatTitleCase(order.paymentStatus)}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <button
                  className={order.paymentStatus === 'verified' ? 'btn-primary' : 'btn-ghost'}
                  disabled={updating || order.paymentStatus === 'verified'}
                  onClick={() => updatePaymentStatus('verified')}
                  style={{
                    fontSize: '0.8125rem',
                    justifyContent: 'flex-start',
                    padding: '0.5rem 0.75rem',
                    color: order.paymentStatus === 'verified' ? '#fff' : '#34D399',
                    borderColor: 'rgba(52,211,153,0.3)',
                  }}
                >
                  <i className="fa-solid fa-circle-check" style={{ marginRight: '0.4rem' }} />
                  {order.paymentStatus === 'verified' ? 'Payment Verified' : 'Mark as Verified'}
                </button>

                <button
                  className={order.paymentStatus === 'pending' ? 'btn-primary' : 'btn-ghost'}
                  disabled={updating || order.paymentStatus === 'pending'}
                  onClick={() => updatePaymentStatus('pending')}
                  style={{
                    fontSize: '0.8125rem',
                    justifyContent: 'flex-start',
                    padding: '0.5rem 0.75rem',
                    color: order.paymentStatus === 'pending' ? '#fff' : '#F59E0B',
                    borderColor: 'rgba(245,158,11,0.3)',
                  }}
                >
                  <i className="fa-solid fa-clock" style={{ marginRight: '0.4rem' }} />
                  {order.paymentStatus === 'pending' ? 'Payment Pending' : 'Mark as Pending'}
                </button>

                <button
                  className={order.paymentStatus === 'failed' ? 'btn-primary' : 'btn-ghost'}
                  disabled={updating || order.paymentStatus === 'failed'}
                  onClick={() => updatePaymentStatus('failed')}
                  style={{
                    fontSize: '0.8125rem',
                    justifyContent: 'flex-start',
                    padding: '0.5rem 0.75rem',
                    color: order.paymentStatus === 'failed' ? '#fff' : '#F87171',
                    borderColor: 'rgba(248,113,113,0.3)',
                  }}
                >
                  <i className="fa-solid fa-circle-xmark" style={{ marginRight: '0.4rem' }} />
                  {order.paymentStatus === 'failed' ? 'Payment Failed' : 'Mark as Failed'}
                </button>
              </div>
            </div>

            {/* Status actions */}
            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <div
                style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 600,
                  fontSize: '0.9375rem',
                  color: '#F1EFE7',
                  marginBottom: '1rem',
                }}
              >
                Order Lifecycle Status
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {STATUS_FLOW.map((s) => (
                  <button
                    key={s}
                    className={order.status === s ? 'btn-primary' : 'btn-ghost'}
                    disabled={updating || order.status === s}
                    onClick={() => updateStatus(s)}
                    style={{ fontSize: '0.875rem', justifyContent: 'flex-start', padding: '0.5rem 0.875rem' }}
                  >
                    {formatTitleCase(s)}
                  </button>
                ))}
                <button
                  className="btn-ghost"
                  disabled={updating || order.status === 'rejected'}
                  onClick={() => updateStatus('rejected')}
                  style={{
                    fontSize: '0.875rem',
                    justifyContent: 'flex-start',
                    padding: '0.5rem 0.875rem',
                    color: '#F87171',
                    borderColor: 'rgba(248,113,113,0.2)',
                  }}
                >
                  Reject
                </button>
              </div>
            </div>

            {/* Admin notes */}
            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <label className="form-label">Admin Notes</label>
              <textarea
                className="form-input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{ resize: 'vertical', marginBottom: '0.625rem' }}
              />
              <button
                className="btn-ghost"
                onClick={saveNotes}
                disabled={updating}
                style={{ width: '100%', fontSize: '0.8125rem' }}
              >
                Save Notes
              </button>
            </div>

            {/* Biodata files */}
            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <div
                style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 600,
                  fontSize: '0.9375rem',
                  color: '#F1EFE7',
                  marginBottom: '0.875rem',
                }}
              >
                Generated Files
              </div>
              {isDeleted ? (
                <p style={{ color: '#F59E0B', fontSize: '0.8125rem' }}>Files deleted (retention expired)</p>
              ) : (
                <>
                  {order.biodataPdfUrl && (
                    <a
                      href={order.biodataPdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline"
                      style={{ display: 'block', marginBottom: '0.5rem', textAlign: 'center', fontSize: '0.8125rem' }}
                    >
                      <i className="fa-solid fa-file-pdf" /> Download PDF
                    </a>
                  )}
                  {order.biodataJpgUrl && (
                    <a
                      href={order.biodataJpgUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline"
                      style={{ display: 'block', marginBottom: '0.5rem', textAlign: 'center', fontSize: '0.8125rem' }}
                    >
                      <i className="fa-solid fa-image" /> Download JPG
                    </a>
                  )}
                  {!order.biodataPdfUrl && !order.biodataJpgUrl && (
                    <p style={{ color: '#6B7280', fontSize: '0.8125rem', marginBottom: '0.625rem' }}>
                      Not yet generated
                    </p>
                  )}

                  {/* Send Email Action Button */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.35rem', marginBottom: '0.5rem' }}>
                    {order.paymentStatus !== 'verified' && (
                      <div
                        style={{
                          background: 'rgba(245, 158, 11, 0.08)',
                          border: '1px solid rgba(245, 158, 11, 0.25)',
                          borderRadius: '4px',
                          padding: '0.4rem 0.6rem',
                          marginBottom: '0.25rem',
                          fontSize: '0.75rem',
                          color: '#F59E0B',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        <i className="fa-solid fa-lock" />
                        <span>Payment status must be <strong>Verified</strong> to send email.</span>
                      </div>
                    )}

                    <button
                      className="btn-primary"
                      onClick={() => handleSendEmail(order.customerEmail)}
                      disabled={updating || sendingEmail || isDeleted || order.paymentStatus !== 'verified'}
                      style={{
                        width: '100%',
                        fontSize: '0.8125rem',
                        padding: '0.55rem 0.75rem',
                        justifyContent: 'center',
                        gap: '0.45rem',
                        opacity: order.paymentStatus !== 'verified' ? 0.5 : 1,
                        cursor: order.paymentStatus !== 'verified' ? 'not-allowed' : 'pointer',
                      }}
                      title={order.paymentStatus !== 'verified' ? 'Payment status must be Verified before emailing files' : 'Send to Customer Email'}
                    >
                      {sendingEmail ? (
                        <>
                          <i className="fa-solid fa-spinner fa-spin" /> Sending Email…
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-paper-plane" /> Send to Customer Email
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={openEmailModal}
                      disabled={updating || sendingEmail || isDeleted || order.paymentStatus !== 'verified'}
                      style={{
                        fontSize: '0.75rem',
                        padding: '0.25rem 0.5rem',
                        color: '#C8A951',
                        opacity: order.paymentStatus !== 'verified' ? 0.5 : 1,
                        cursor: order.paymentStatus !== 'verified' ? 'not-allowed' : 'pointer',
                      }}
                      title={order.paymentStatus !== 'verified' ? 'Payment status must be Verified before emailing files' : 'Send to Custom Email Address'}
                    >
                      <i className="fa-solid fa-envelope" /> Send to Custom Email Address…
                    </button>
                  </div>

                  {order.deliverySentAt && (
                    <div
                      style={{
                        background: 'rgba(52,211,153,0.08)',
                        border: '1px solid rgba(52,211,153,0.25)',
                        borderRadius: '4px',
                        padding: '0.4rem 0.6rem',
                        marginBottom: '0.625rem',
                        fontSize: '0.75rem',
                        color: '#34D399',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <i className="fa-solid fa-circle-check" />
                      <span>Sent to <strong>{order.deliveryEmail || order.customerEmail}</strong> on {new Date(order.deliverySentAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                    </div>
                  )}

                  <button
                    className="btn-ghost"
                    onClick={regenerate}
                    disabled={updating || isDeleted}
                    style={{ width: '100%', fontSize: '0.8125rem' }}
                  >
                    <i className="fa-solid fa-rotate" /> Regenerate Files
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Order Layout Editor Modal */}
        {showLayoutEditor && activeTemplate && (
          <LayoutEditor
            template={activeTemplate}
            formData={order.formDataSnapshot}
            initialLayout={order.customLayout || order.templateId?.fieldLayout || activeTemplate?.fieldLayout}
            useSampleData={false}
            title="SUPPORT LAYOUT EDITOR"
            subtitle={`Order ${order.orderId} · ${order.customerName} (${templateName})`}
            saveButtonText="Save & Regenerate Files"
            onClose={() => setShowLayoutEditor(false)}
            onSave={async (newLayout) => {
              const d = await apiCall(`/orders/${order._id}/layout`, {
                method: 'PATCH',
                body: JSON.stringify({ layout: newLayout }),
              })
              setOrder(d.order)
              toast.success('Custom layout saved and biodata files regenerated!')
              setShowLayoutEditor(false)
            }}
          />
        )}

        {/* Edit Biodata Values Modal */}
        {showDataEditor && (
          <BiodataEditModal
            formData={editingForm}
            saving={savingData}
            onClose={() => setShowDataEditor(false)}
            onSave={handleSaveBiodata}
          />
        )}

        {/* Send Email Modal */}
        {showEmailModal && order && (
          <SendEmailModal
            initialEmail={emailRecipient || order.customerEmail || ''}
            order={order}
            sending={sendingEmail}
            onClose={() => setShowEmailModal(false)}
            onSend={handleSendEmail}
          />
        )}

        {/* Delete Order Confirmation Modal (Superadmin) */}
        {showDeleteModal && order && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 600,
              background: 'rgba(0,0,0,0.75)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem',
            }}
          >
            <div
              className="glass-card"
              style={{
                width: '100%',
                maxWidth: '440px',
                background: '#110d24',
                borderColor: 'rgba(248, 113, 113, 0.4)',
                borderRadius: '0.75rem',
                boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8)',
                padding: '1.5rem',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  background: 'rgba(248, 113, 113, 0.15)',
                  color: '#F87171',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.35rem',
                  margin: '0 auto 1rem',
                }}
              >
                <i className="fa-solid fa-triangle-exclamation" />
              </div>

              <h3 style={{ margin: '0 0 0.5rem', color: '#F1EFE7', fontSize: '1.15rem', fontWeight: 700 }}>
                Delete Order Permanently?
              </h3>
              <p style={{ color: '#9CA3AF', fontSize: '0.85rem', marginBottom: '1.25rem', lineHeight: '1.45' }}>
                Are you sure you want to permanently delete order <strong style={{ color: '#C8A951' }}>{order.orderId}</strong> belonging to <strong>{order.customerName}</strong>?
                <br /><br />
                <span style={{ color: '#F87171', fontSize: '0.8rem' }}>
                  This will permanently remove the order record and delete generated PDF/JPG files. This action cannot be undone.
                </span>
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleting}
                  style={{ fontSize: '0.8125rem' }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteOrder}
                  disabled={deleting}
                  style={{
                    background: '#DC2626',
                    color: '#FFF',
                    border: 'none',
                    borderRadius: '0.375rem',
                    padding: '0.55rem 1.25rem',
                    fontWeight: 600,
                    fontSize: '0.8125rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  {deleting ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin" /> Deleting…
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-trash-can" /> Yes, Delete Order
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

function Section({ title, action, children }) {
  return (
    <div className="glass-card" style={{ padding: '1.25rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(200, 169, 81, 0.15)',
          paddingBottom: '0.375rem',
          marginBottom: '0.875rem',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-family-display)',
            fontWeight: 700,
            fontSize: '0.875rem',
            color: '#C8A951',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
          }}
        >
          {title}
        </span>
        {action}
      </div>
      {children}
    </div>
  )
}

function Row({ label, value, mono, fullWidth, titleCase = false }) {
  if (value === undefined || value === null || value === '' || value === 'undefined' || value === 'null') return null
  const isReactNode = typeof value === 'object' && value !== null
  const displayVal = isReactNode ? value : (titleCase ? formatTitleCase(String(value)) : String(value))
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: fullWidth ? 'column' : 'row',
        gap: fullWidth ? '0.2rem' : '0.75rem',
        padding: '0.35rem 0',
        borderBottom: '1px solid rgba(255,255,255,0.03)',
        alignItems: fullWidth ? 'flex-start' : 'baseline',
        gridColumn: fullWidth ? '1 / -1' : 'auto',
      }}
    >
      <span style={{ color: '#9CA3AF', fontSize: '0.8125rem', flexShrink: 0, minWidth: '115px', fontWeight: 500 }}>
        {label}
      </span>
      <span
        style={{
          color: '#F1EFE7',
          fontSize: '0.875rem',
          fontFamily: mono ? 'monospace' : 'inherit',
          wordBreak: 'break-word',
          overflowWrap: 'anywhere',
          flex: 1,
        }}
      >
        {displayVal}
      </span>
    </div>
  )
}

function BiodataInfoView({ form }) {
  const dob = form.dob || [form.dobDay, form.dobMonth, form.dobYear].filter(Boolean).join(' / ')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* 1. Spiritual Section */}
      {(form.godName || form.godIcon) && (
        <div style={{ background: 'rgba(0,0,0,0.15)', padding: '0.875rem', borderRadius: '0.5rem', border: '1px solid rgba(255,255,255,0.04)' }}>
          <div style={{ fontSize: '0.75rem', color: '#C8A951', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem' }}>
            Spiritual Details
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', alignItems: 'center' }}>
            <Row label="Mangalacharan" value={form.godName} />
            {form.godIcon && (
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '0.35rem 0' }}>
                <span style={{ color: '#9CA3AF', fontSize: '0.8125rem', minWidth: '115px' }}>Deity Icon</span>
                <img
                  src={form.godIcon}
                  alt="Deity"
                  style={{ width: '28px', height: '28px', objectFit: 'contain', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', padding: '2px' }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Personal Section */}
      <div style={{ background: 'rgba(0,0,0,0.15)', padding: '0.875rem', borderRadius: '0.5rem', border: '1px solid rgba(255,255,255,0.04)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', color: '#C8A951', fontWeight: 700, textTransform: 'uppercase' }}>
            Personal Information
          </span>
          {form.photo && (
            <img
              src={form.photo}
              alt="Candidate"
              style={{ width: '42px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #C8A951' }}
            />
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <Row label="Full Name" value={form.name} />
          <Row label="Date of Birth" value={dob} />
          <Row label="Time of Birth" value={form.timeOfBirth} />
          <Row label="Place of Birth" value={form.placeOfBirth} titleCase />
          <Row label="Religion" value={form.religion} titleCase />
          <Row label="Caste / Subcaste" value={form.caste} titleCase />
          <Row label="Mother Tongue" value={form.motherTongue} titleCase />
          <Row label="Gotra" value={form.gotra} titleCase />
          <Row label="Nakshatra" value={form.nakshatra} titleCase />
          <Row label="Rashi" value={form.rashi} titleCase />
          <Row label="Marital Status" value={form.maritalStatus} titleCase />
          <Row label="Complexion" value={form.complexion} titleCase />
          <Row label="Height" value={form.height} />
          <Row label="Weight" value={form.weight} />
          <Row label="Blood Group" value={form.bloodGroup ? form.bloodGroup.toUpperCase() : ''} />
          <Row label="Annual Income" value={form.salary} />
          <Row label="Higher Education" value={form.higherEducation} fullWidth />
          <Row label="Job / Occupation" value={form.occupation} fullWidth />
        </div>
      </div>

      {/* 3. Family Section */}
      <div style={{ background: 'rgba(0,0,0,0.15)', padding: '0.875rem', borderRadius: '0.5rem', border: '1px solid rgba(255,255,255,0.04)' }}>
        <div style={{ fontSize: '0.75rem', color: '#C8A951', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem' }}>
          Family Details
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <Row label="Father's Name" value={form.fatherName} />
          <Row label="Father's Occupation" value={form.fatherOccupation} />
          <Row label="Mother's Name" value={form.motherName} />
          <Row label="Mother's Occupation" value={form.motherOccupation} />
          <Row label="Brothers" value={form.brothers} />
          <Row label="Sisters" value={form.sisters} />
          <Row label="Uncle" value={form.uncle} />
          <Row label="Relatives / Notes" value={form.relatives} fullWidth />
        </div>
      </div>

      {/* 4. Contact Section */}
      <div style={{ background: 'rgba(0,0,0,0.15)', padding: '0.875rem', borderRadius: '0.5rem', border: '1px solid rgba(255,255,255,0.04)' }}>
        <div style={{ fontSize: '0.75rem', color: '#C8A951', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem' }}>
          Contact Information
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
          <Row label="Mobile Number" value={form.mobile} />
          <Row label="WhatsApp Number" value={form.whatsapp} />
          <Row label="Email Address" value={form.email} fullWidth />
          <Row label="Full Address" value={form.address} fullWidth />
        </div>
      </div>
    </div>
  )
}

function BiodataEditModal({ formData, saving, onClose, onSave }) {
  const [activeTab, setActiveTab] = useState('personal')
  const [data, setData] = useState({ ...formData })
  const [showGodSelector, setShowGodSelector] = useState(false)
  const { toast } = useToast()

  const sanitizePhone = (val) => val.replace(/[^0-9+\s\-()]/g, '')
  const update = (key, val) => setData((d) => ({ ...d, [key]: val }))

  const mobileError = data.mobile && !isValidMobile(data.mobile) ? 'Please enter a valid mobile number' : null
  const whatsappError = data.whatsapp && !isValidMobile(data.whatsapp) ? 'Please enter a valid WhatsApp number' : null
  const emailError = data.email && !isValidEmail(data.email) ? 'Please enter a valid email address (e.g. name@example.com)' : null

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!data.name || !data.name.trim()) {
      toast.error('Candidate Full Name is required.')
      setActiveTab('personal')
      return
    }

    if (data.mobile && !isValidMobile(data.mobile)) {
      toast.error('Please enter a valid mobile number.')
      setActiveTab('contact')
      return
    }

    if (data.whatsapp && !isValidMobile(data.whatsapp)) {
      toast.error('Please enter a valid WhatsApp number.')
      setActiveTab('contact')
      return
    }

    if (data.email && !isValidEmail(data.email)) {
      toast.error('Please enter a valid email address.')
      setActiveTab('contact')
      return
    }

    const formattedDob = [data.dobDay, data.dobMonth, data.dobYear].filter(Boolean).join('/')
    onSave({
      ...data,
      dob: formattedDob || data.dob || '',
      mobile: data.mobile ? normalizeMobile(data.mobile) : '',
      whatsapp: data.whatsapp ? normalizeMobile(data.whatsapp) : '',
      email: data.email ? data.email.trim() : '',
    })
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 600,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        className="glass-card"
        style={{
          width: '100%',
          maxWidth: '750px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#110d24',
          borderColor: 'rgba(200, 169, 81, 0.3)',
          borderRadius: '0.75rem',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8)',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.125rem 1.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: 'var(--font-family-display)',
                fontWeight: 700,
                fontSize: '1.125rem',
                color: '#F1EFE7',
                margin: 0,
              }}
            >
              Edit Submitted Biodata Information
            </h2>
            <p style={{ color: '#9CA3AF', fontSize: '0.8rem', margin: '0.2rem 0 0' }}>
              Updating values will re-render the layout and automatically regenerate the PDF & JPG files.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 0,
              color: '#9CA3AF',
              fontSize: '1.25rem',
              cursor: 'pointer',
              padding: '0.25rem',
            }}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '0.5rem',
            padding: '0.75rem 1.5rem 0',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          {[
            { id: 'personal', label: 'Personal', icon: 'fa-user' },
            { id: 'family', label: 'Family', icon: 'fa-users' },
            { id: 'contact', label: 'Contact', icon: 'fa-phone' },
            { id: 'spiritual', label: 'Spiritual', icon: 'fa-om' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '0.6rem 0.5rem',
                background: activeTab === tab.id ? 'rgba(200, 169, 81, 0.15)' : 'transparent',
                border: 'none',
                borderBottom: activeTab === tab.id ? '2px solid #C8A951' : '2px solid transparent',
                color: activeTab === tab.id ? '#C8A951' : '#9CA3AF',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
              }}
            >
              <i className={`fa-solid ${tab.icon}`} /> {tab.label}
            </button>
          ))}
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div style={{ padding: '1.25rem 1.5rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {activeTab === 'personal' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                {/* Photo Upload & Preview */}
                <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem 1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '0.625rem', border: '1px solid rgba(255,255,255,0.06)' }}>
                  {data.photo ? (
                    <img
                      src={data.photo}
                      alt="Candidate"
                      style={{ width: '54px', height: '64px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #C8A951' }}
                    />
                  ) : (
                    <div style={{ width: '54px', height: '64px', background: 'rgba(255,255,255,0.05)', borderRadius: '6px', display: 'grid', placeItems: 'center', color: '#6B7280' }}>
                      <i className="fa-solid fa-camera" />
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input
                      type="file"
                      id="modal-candidate-photo-upload"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const reader = new FileReader()
                        reader.onload = (ev) => update('photo', ev.target.result)
                        reader.readAsDataURL(file)
                      }}
                    />
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ fontSize: '0.78rem', padding: '0.4rem 0.85rem' }}
                      onClick={() => document.getElementById('modal-candidate-photo-upload')?.click()}
                    >
                      <i className="fa-solid fa-cloud-arrow-up" /> {data.photo ? 'Change Candidate Photo' : 'Upload Candidate Photo'}
                    </button>
                    {data.photo && (
                      <button
                        type="button"
                        className="btn-ghost"
                        style={{ fontSize: '0.78rem', padding: '0.4rem 0.85rem', color: '#F87171' }}
                        onClick={() => update('photo', null)}
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                </div>

                {/* Candidate Full Name */}
                <EditInput label="Candidate Full Name" value={data.name} onChange={(v) => update('name', v)} placeholder="e.g. Priya Sharma" required fullWidth />

                {/* Date of Birth (Day / Month / Year Dropdowns) */}
                <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ color: '#D1D5DB', fontSize: '0.8125rem', fontWeight: 600 }}>
                    Date of Birth
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr 1.2fr', gap: '0.5rem' }}>
                    <select
                      className="form-input"
                      value={data.dobDay || ''}
                      onChange={(e) => update('dobDay', e.target.value)}
                      style={{ cursor: 'pointer', appearance: 'auto', background: 'rgba(255,255,255,0.05)', color: data.dobDay ? '#F1EFE7' : '#6B7280' }}
                    >
                      <option value="" style={{ background: '#130e26', color: '#6B7280' }}>Day</option>
                      {DAY_OPTIONS.map((d) => (
                        <option key={d} value={d} style={{ background: '#130e26', color: '#F1EFE7' }}>{d}</option>
                      ))}
                    </select>

                    <select
                      className="form-input"
                      value={data.dobMonth || ''}
                      onChange={(e) => update('dobMonth', e.target.value)}
                      style={{ cursor: 'pointer', appearance: 'auto', background: 'rgba(255,255,255,0.05)', color: data.dobMonth ? '#F1EFE7' : '#6B7280' }}
                    >
                      <option value="" style={{ background: '#130e26', color: '#6B7280' }}>Month</option>
                      {MONTH_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value} style={{ background: '#130e26', color: '#F1EFE7' }}>{m.label}</option>
                      ))}
                    </select>

                    <select
                      className="form-input"
                      value={data.dobYear || ''}
                      onChange={(e) => update('dobYear', e.target.value)}
                      style={{ cursor: 'pointer', appearance: 'auto', background: 'rgba(255,255,255,0.05)', color: data.dobYear ? '#F1EFE7' : '#6B7280' }}
                    >
                      <option value="" style={{ background: '#130e26', color: '#6B7280' }}>Year</option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y} style={{ background: '#130e26', color: '#F1EFE7' }}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <EditInput label="Time of Birth" value={data.timeOfBirth} onChange={(v) => update('timeOfBirth', v)} placeholder="e.g. 10:30 AM" />
                <EditInput label="Place of Birth" value={data.placeOfBirth} onChange={(v) => update('placeOfBirth', v)} placeholder="e.g. Mumbai, Maharashtra" />

                <EditInput label="Religion" value={data.religion} onChange={(v) => update('religion', v)} placeholder="e.g. Hindu" />
                <EditInput label="Caste / Subcaste" value={data.caste} onChange={(v) => update('caste', v)} placeholder="e.g. Brahmin" />

                <EditInput label="Mother Tongue" value={data.motherTongue} onChange={(v) => update('motherTongue', v)} placeholder="e.g. Marathi" />
                <EditDatalist label="Gotra" value={data.gotra} onChange={(v) => update('gotra', v)} options={GOTRA_OPTIONS} listId="admin-gotra-list" placeholder="e.g. Kashyapa" />

                <EditDatalist label="Nakshatra" value={data.nakshatra} onChange={(v) => update('nakshatra', v)} options={NAKSHATRA_OPTIONS} listId="admin-nakshatra-list" placeholder="e.g. Rohini" />
                <EditDatalist label="Rashi (Zodiac)" value={data.rashi} onChange={(v) => update('rashi', v)} options={RASHI_OPTIONS} listId="admin-rashi-list" placeholder="e.g. Aries (Mesha)" />

                <EditDatalist label="Marital Status" value={data.maritalStatus} onChange={(v) => update('maritalStatus', v)} options={MARITAL_STATUS_OPTIONS} listId="admin-marital-list" placeholder="e.g. Never Married" />
                <EditDatalist label="Complexion" value={data.complexion} onChange={(v) => update('complexion', v)} options={COMPLEXION_OPTIONS} listId="admin-complexion-list" placeholder="e.g. Fair" />

                <EditDatalist label="Height" value={data.height} onChange={(v) => update('height', v)} options={HEIGHT_OPTIONS} listId="admin-height-list" placeholder="e.g. 5 ft. 6 in." />
                <EditInput label="Weight" value={data.weight} onChange={(v) => update('weight', v)} placeholder="e.g. 58 kg" />

                <EditDatalist label="Blood Group" value={data.bloodGroup} onChange={(v) => update('bloodGroup', v)} options={BLOOD_GROUP_OPTIONS} listId="admin-blood-list" placeholder="e.g. B+" />
                <EditInput label="Annual Income / Salary" value={data.salary} onChange={(v) => update('salary', v)} placeholder="e.g. ₹8 LPA" />

                <EditInput label="Higher Education" value={data.higherEducation} onChange={(v) => update('higherEducation', v)} placeholder="e.g. B.Tech in Computer Science" fullWidth />
                <EditInput label="Job / Occupation" value={data.occupation} onChange={(v) => update('occupation', v)} placeholder="e.g. Software Engineer at TCS" fullWidth />
              </div>
            )}

            {activeTab === 'family' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <EditInput label="Father's Name" value={data.fatherName} onChange={(v) => update('fatherName', v)} placeholder="e.g. Ramesh Sharma" />
                <EditInput label="Father's Occupation" value={data.fatherOccupation} onChange={(v) => update('fatherOccupation', v)} placeholder="e.g. Retired Government Officer" />
                <EditInput label="Mother's Name" value={data.motherName} onChange={(v) => update('motherName', v)} placeholder="e.g. Sunita Sharma" />
                <EditInput label="Mother's Occupation" value={data.motherOccupation} onChange={(v) => update('motherOccupation', v)} placeholder="e.g. Homemaker" />
                <EditInput label="Brothers" value={data.brothers} onChange={(v) => update('brothers', v)} placeholder="e.g. 1 Elder Brother (Married, works as Engineer)" fullWidth isTextarea rows={2} />
                <EditInput label="Sisters" value={data.sisters} onChange={(v) => update('sisters', v)} placeholder="e.g. 1 Younger Sister (Pursuing MBBS)" fullWidth isTextarea rows={2} />
                <EditInput label="Uncle / Mama Details" value={data.uncle} onChange={(v) => update('uncle', v)} placeholder="e.g. Suresh Patel (Business, Ahmedabad)" fullWidth />
                <EditInput label="Other Relatives / Additional Info" value={data.relatives} onChange={(v) => update('relatives', v)} placeholder="e.g. Paternal uncle is a Retired IAS Officer" fullWidth isTextarea rows={2} />
              </div>
            )}

            {activeTab === 'contact' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <EditInput
                  label="Mobile Number"
                  value={data.mobile}
                  onChange={(v) => update('mobile', sanitizePhone(v))}
                  placeholder="+91 98765 43210"
                  type="tel"
                  error={mobileError}
                />
                <EditInput
                  label="WhatsApp Number"
                  value={data.whatsapp}
                  onChange={(v) => update('whatsapp', sanitizePhone(v))}
                  placeholder="+91 98765 43210"
                  type="tel"
                  error={whatsappError}
                />
                <EditInput
                  label="Email Address"
                  value={data.email}
                  onChange={(v) => update('email', v)}
                  placeholder="your@email.com"
                  type="email"
                  fullWidth
                  error={emailError}
                />
                <EditInput
                  label="Residential Address"
                  value={data.address}
                  onChange={(v) => update('address', v)}
                  placeholder="Full address with city and PIN code"
                  fullWidth
                  isTextarea
                  rows={3}
                />
              </div>
            )}

            {activeTab === 'spiritual' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div>
                  <label style={{ color: '#D1D5DB', fontSize: '0.8125rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                    Mangalacharan (Deity Mantra / Name)
                  </label>
                  <div style={{ display: 'flex', gap: '0.625rem' }}>
                    <input
                      className="form-input"
                      value={data.godName || ''}
                      onChange={(e) => update('godName', e.target.value)}
                      placeholder="e.g. ॥ Shree Ganeshay Namah ॥"
                      style={{ flex: 1 }}
                    />
                    {data.godName && (
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => update('godName', '')}
                        style={{ flexShrink: 0, padding: '0.5rem 0.75rem' }}
                        title="Clear deity name"
                      >
                        <i className="fa-solid fa-xmark" />
                      </button>
                    )}
                  </div>
                  <p style={{ color: '#6B7280', fontSize: '0.78rem', marginTop: '0.3rem' }}>
                    e.g. ॥ Shree Ganeshay Namah ॥ — leave blank to skip
                  </p>
                </div>

                <div>
                  <label style={{ color: '#D1D5DB', fontSize: '0.8125rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                    Deity Icon
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    {data.godIcon ? (
                      <img
                        src={data.godIcon}
                        alt="Selected deity"
                        style={{
                          width: '56px',
                          height: '56px',
                          objectFit: 'contain',
                          background: 'rgba(255,255,255,0.05)',
                          borderRadius: '0.625rem',
                          border: '1px solid rgba(200,169,81,0.35)',
                          padding: '4px',
                        }}
                        onError={(e) => (e.target.style.display = 'none')}
                      />
                    ) : (
                      <div
                        style={{
                          width: '56px',
                          height: '56px',
                          background: 'rgba(255,255,255,0.03)',
                          borderRadius: '0.625rem',
                          border: '1px dashed rgba(200,169,81,0.25)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#4B5563',
                        }}
                      >
                        <i className="fa-solid fa-om" style={{ fontSize: '1.25rem' }} />
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '0.45rem 0.85rem', fontSize: '0.8125rem' }}
                        onClick={() => setShowGodSelector(true)}
                      >
                        <i className="fa-solid fa-om" style={{ marginRight: '0.35rem' }} />
                        {data.godIcon ? 'Change Deity Icon' : 'Select Deity Icon'}
                      </button>
                      {data.godIcon && (
                        <button
                          type="button"
                          className="btn-ghost"
                          style={{ padding: '0.45rem 0.85rem', fontSize: '0.8125rem', color: '#F87171' }}
                          onClick={() => update('godIcon', null)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                  <p style={{ color: '#6B7280', fontSize: '0.78rem', marginTop: '0.35rem' }}>
                    Choose any deity icon across Hindu, Muslim, Buddhist, Jain, Christian, or Sikh collections, or upload a custom image.
                  </p>
                </div>

                {showGodSelector && (
                  <GodIconSelector
                    currentIcon={data.godIcon}
                    currentName={data.godName}
                    onSelectIcon={(v) => update('godIcon', v)}
                    onSelectName={(v) => update('godName', v)}
                    onClose={() => setShowGodSelector(false)}
                  />
                )}
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div
            style={{
              padding: '1rem 1.5rem',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem',
              background: '#0d091e',
            }}
          >
            <button type="button" className="btn-ghost" onClick={onClose} disabled={saving} style={{ fontSize: '0.875rem' }}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving} style={{ fontSize: '0.875rem', padding: '0.65rem 1.25rem' }}>
              {saving ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin" /> Regenerating Files…
                </>
              ) : (
                <>
                  <i className="fa-solid fa-floppy-disk" /> Save & Regenerate Files
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EditInput({ label, value, onChange, placeholder, required, fullWidth, isTextarea, rows = 3, type = 'text', hint, error }) {
  return (
    <div style={{ gridColumn: fullWidth ? '1 / -1' : 'auto', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
      <label style={{ color: '#D1D5DB', fontSize: '0.8125rem', fontWeight: 600 }}>
        {label} {required && <span style={{ color: '#EF4444' }}>*</span>}
      </label>
      {isTextarea ? (
        <textarea
          className="form-input"
          rows={rows}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{ resize: 'vertical', borderColor: error ? '#EF4444' : undefined }}
        />
      ) : (
        <input
          type={type}
          className="form-input"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          style={{ borderColor: error ? '#EF4444' : undefined }}
        />
      )}
      {error && (
        <p style={{ color: '#F87171', fontSize: '0.75rem', margin: '0.15rem 0 0', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
          <i className="fa-solid fa-circle-exclamation" /> {error}
        </p>
      )}
      {hint && !error && <span style={{ color: '#6B7280', fontSize: '0.75rem' }}>{hint}</span>}
    </div>
  )
}

function EditSelect({ label, value, onChange, options, placeholder = 'Select...', fullWidth, required }) {
  return (
    <div style={{ gridColumn: fullWidth ? '1 / -1' : 'auto', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
      <label style={{ color: '#D1D5DB', fontSize: '0.8125rem', fontWeight: 600 }}>
        {label} {required && <span style={{ color: '#EF4444' }}>*</span>}
      </label>
      <select
        className="form-input"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        style={{
          cursor: 'pointer',
          appearance: 'auto',
          color: value ? '#F1EFE7' : '#6B7280',
          background: 'rgba(255,255,255,0.05)',
        }}
      >
        <option value="" style={{ background: '#130e26', color: '#6B7280' }}>
          {placeholder}
        </option>
        {options.map((opt) => {
          const val = typeof opt === 'object' ? opt.value : opt
          const lbl = typeof opt === 'object' ? opt.label : opt
          return (
            <option key={val} value={val} style={{ background: '#130e26', color: '#F1EFE7' }}>
              {lbl}
            </option>
          )
        })}
      </select>
    </div>
  )
}

function EditDatalist({ label, value, onChange, options, listId, placeholder, fullWidth }) {
  return (
    <div style={{ gridColumn: fullWidth ? '1 / -1' : 'auto', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
      <label style={{ color: '#D1D5DB', fontSize: '0.8125rem', fontWeight: 600 }}>
        {label}
      </label>
      <input
        className="form-input"
        list={listId}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      <datalist id={listId}>
        {options.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>
    </div>
  )
}

function SendEmailModal({ initialEmail, order, sending, onClose, onSend }) {
  const [email, setEmail] = useState(initialEmail || '')

  const handleSubmit = (e) => {
    e.preventDefault()
    onSend(email.trim())
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 600,
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        className="glass-card"
        style={{
          width: '100%',
          maxWidth: '480px',
          background: '#110d24',
          borderColor: 'rgba(200, 169, 81, 0.3)',
          borderRadius: '0.75rem',
          boxShadow: '0 25px 80px rgba(0, 0, 0, 0.8)',
          overflow: 'hidden',
          padding: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0, color: '#F1EFE7', fontSize: '1.1rem', fontWeight: 700, fontFamily: 'var(--font-family-display)' }}>
            <i className="fa-solid fa-paper-plane" style={{ color: '#C8A951', marginRight: '0.5rem' }} />
            Send Biodata Files via Email
          </h3>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 0, color: '#9CA3AF', cursor: 'pointer', fontSize: '1.1rem' }}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <p style={{ color: '#9CA3AF', fontSize: '0.8125rem', marginBottom: '1.25rem' }}>
          This will email the generated PDF and JPG attachments for Order <strong>{order.orderId}</strong> ({order.customerName}).
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="form-label">Recipient Email Address</label>
            <input
              className="form-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. customer@example.com"
              required
              autoFocus
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={onClose}
              disabled={sending}
              style={{ fontSize: '0.8125rem' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={sending || !email.trim()}
              style={{ fontSize: '0.8125rem' }}
            >
              {sending ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin" /> Sending Email…
                </>
              ) : (
                <>
                  <i className="fa-solid fa-paper-plane" /> Send Email Now
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import heroImg from '../assets/hero.jpg'
import useTemplates from '../hooks/useTemplates'
import TemplateCard from '../components/TemplateCard'
import useLocalStorage from '../hooks/useLocalStorage'
import usePublicSettings from '../hooks/usePublicSettings'
import SEO from '../components/SEO'

// ─── Static data ────────────────────────────────────────
const TESTIMONIALS = [
  {
    name: 'Anjali Verma', location: 'Delhi',
    avatar: 'AV', color: '#C92444',
    text: 'Took about 10 minutes to fill everything and pick a template. The final biodata looked much better than what I expected.',
    date: '2 weeks ago',
  },
  {
    name: 'Rahul Patil', location: 'Pune',
    avatar: 'RP', color: '#9B1B30',
    text: 'Found a beautiful template and had the final biodata on WhatsApp in under 20 minutes. My parents loved the design.',
    date: '2 weeks ago',
  },
  {
    name: 'Sunil Mehta', role: 'Father of the Bride', rating: 5,
    avatar: 'SM', color: '#C8A951',
    text: 'Clean formatting, no clutter. Very straightforward to use even for someone not very tech-savvy.',
    date: '3 weeks ago',
  },
  {
    name: 'Sneha Agarwal', role: 'Bride-to-be', rating: 5,
    avatar: 'SA', color: '#7C3AED',
    text: 'Had a small correction needed after ordering and the team sorted it out quickly. Good service.',
    date: '1 month ago',
  },
]

const HOW_IT_WORKS = [
  {
    num: '01',
    icon: 'fa-solid fa-pen-to-square',
    title: 'Enter Your Details',
    desc: "Add your name, education, and family details. Don't worry about empty spaces—any field you skip is automatically removed from the final document.",
  },
  {
    num: '02',
    icon: 'fa-solid fa-table-cells-large',
    title: 'Select a Template',
    desc: 'Browse our collection and find a style that suits you best. You can easily switch between designs at any point before checking out.',
  },
  {
    num: '03',
    icon: 'fa-solid fa-shield-halved',
    title: 'Fast & Secure Delivery',
    desc: 'Pay via UPI and upload a quick screenshot. Our team will verify your payment and send your polished PDF and JPG within 10 minutes. Need help? Just click the support button.',
  },
]

// ─── Star component ─────────────────────────────────────
function Stars({ count = 5 }) {
  return (
    <div className="stars">
      {Array.from({ length: count }).map((_, i) => (
        <i key={i} className="fa-solid fa-star" />
      ))}
    </div>
  )
}

export default function HomePage() {
  const { templates } = useTemplates()
  const { dataRetentionDays } = usePublicSettings()
  const [activeFaq, setActiveFaq] = useState(null)
  const [carouselIndex, setCarouselIndex] = useState(0)
  const [itemsPerPage, setItemsPerPage] = useState(3)
  const [, setSelectedTemplateId] = useLocalStorage('biodata_selected_template', null)
  const navigate = useNavigate()

  const faqs = [
    {
      q: 'Do I need any design or tech skills?',
      a: 'No. You fill in a simple form, pick a template, and we generate the biodata. No design work required.',
    },
    {
      q: 'What files do I get after payment?',
      a: 'You get a PDF (good for printing and email) and a JPG (easy to share on WhatsApp). You can choose one or both.',
    },
    {
      q: 'Is my information safe?',
      a: `Your data is only used to create your biodata. We do not share it with anyone, and everything is deleted automatically after ${dataRetentionDays} days.`,
    },
    {
      q: 'Can I make changes after placing an order?',
      a: `Contact us with your order details if something needs correcting. We can make changes within ${dataRetentionDays} days of your order.`,
    },
    {
      q: 'How does UPI payment work?',
      a: 'Scan our QR code or enter the UPI ID, pay the amount, and upload a screenshot. We verify it and send your biodata within a few hours.',
    },
    {
      q: 'Can I add my photo to the biodata?',
      a: "Yes, there's a photo upload step in the form. It's optional — you can skip it if you prefer.",
    },
  ]

  const features = [
    {
      icon: 'fa-solid fa-palette',
      title: 'Beautiful Ready-Made Templates',
      desc: 'Choose from elegant, traditional, and modern layouts designed to make a memorable first impression—no design skills needed.',
    },
    {
      icon: 'fa-solid fa-font',
      title: 'Crisp & Readable Fonts',
      desc: 'Create your biodata in English with crisp, easy-to-read fonts.',
    },
    {
      icon: 'fa-solid fa-camera',
      title: 'Smart Photo Upload',
      desc: 'Easily upload your best photo. It is automatically aligned and framed into your chosen layout without distortion.',
    },
    {
      icon: 'fa-solid fa-download',
      title: 'HD Print & WhatsApp Files',
      desc: 'Receive high-resolution, print-ready PDFs and crystal-clear JPGs optimized for instant sharing on WhatsApp.',
    },
    {
      icon: 'fa-solid fa-lock',
      title: '100% Privacy & Auto-Delete',
      desc: `Your personal details remain confidential. We never share your data, and all records are automatically deleted after ${dataRetentionDays} days.`,
    },
    {
      icon: 'fa-solid fa-bolt',
      title: 'Fast & Easy (Under 10 Mins)',
      desc: 'Complete your entire biodata, preview designs, and download your final file in less than 10 minutes.',
    },
  ]

  const touchStartX = useRef(null)
  const touchEndX = useRef(null)

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) {
        setItemsPerPage(1)
      } else if (window.innerWidth < 1024) {
        setItemsPerPage(2)
      } else {
        setItemsPerPage(3)
      }
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const visibleCount = Math.min(itemsPerPage, Math.max(1, templates.length))
  const maxIndex = Math.max(0, templates.length - visibleCount)

  useEffect(() => {
    setCarouselIndex(i => Math.min(i, maxIndex))
  }, [maxIndex])

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX
  }

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return
    const diff = touchStartX.current - touchEndX.current
    if (diff > 45) {
      setCarouselIndex(i => Math.min(maxIndex, i + 1))
    } else if (diff < -45) {
      setCarouselIndex(i => Math.max(0, i - 1))
    }
    touchStartX.current = null
    touchEndX.current = null
  }

  const handleUseTemplate = (template) => {
    setSelectedTemplateId(template.id)
    try {
      const stored = localStorage.getItem('biodata_form_data')
      const current = stored ? JSON.parse(stored) : {}
      localStorage.setItem('biodata_form_data', JSON.stringify({ ...current, selectedTemplateId: template.id }))
    } catch { /* storage fallback */ }
    navigate(`/create?template=${template.id}`)
  }

  return (
    <div style={{ overflowX: 'hidden' }}>
      <SEO
        title="Matrimonial Services & Marriage Biodata Generator"
        description="Create beautiful marriage biodatas in minutes. Choose elegant templates, fill details, and download instant high-resolution PDF/JPG."
        canonicalUrl="https://biodata-generator-eight.vercel.app/"
      />

      {/* ── Hero ────────────────────────────────────── */}
      <section className="hero-gradient" style={{
        minHeight: '92vh',
        display: 'flex', alignItems: 'center',
        padding: '4rem 1.5rem',
      }}>
        <div className="container-lg hero-grid" style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.15fr',
          gap: '3rem',
          alignItems: 'center',
        }}>
          {/* Left */}
          <div style={{ animation: 'fadeInUp 0.6s ease forwards' }}>
            <h1 style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: 'clamp(2rem, 4.5vw, 3.25rem)',
              fontWeight: 800, lineHeight: 1.1,
              color: '#F1EFE7', marginBottom: '1.25rem',
            }}>
              Create Your Marriage Biodata{' '}
              <span className="shimmer-text">Online</span>
            </h1>
            <p style={{
              color: '#9CA3AF', fontSize: '1.0625rem',
              lineHeight: 1.75, marginBottom: '2rem', maxWidth: '42ch',
            }}>
              Pick a template, fill in your details, and get a print-ready biodata as PDF and JPG. Simple as that.
            </p>
            <div style={{ display: 'flex', gap: '0.875rem', flexWrap: 'wrap' }}>
              <Link to="/create" className="btn-primary" style={{ fontSize: '1rem', padding: '0.875rem 1.875rem' }}>
                <i className="fa-solid fa-plus" />
                Create Your Biodata
              </Link>
              <Link to="/templates" className="btn-outline" style={{ fontSize: '1rem', padding: '0.875rem 1.875rem' }}>
                Browse Templates
              </Link>
            </div>

            {/* Checklist */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '2rem' }}>
              {['No design skill needed', 'All sections optional', 'Delivered within a few hours'].map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', color: '#9CA3AF', fontSize: '0.9rem' }}>
                  <i className="fa-solid fa-circle-check" style={{ color: '#C8A951', fontSize: '0.875rem', flexShrink: 0 }} />
                  {item}
                </div>
              ))}
            </div>
          </div>

          {/* Right — Hero image */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
            <div style={{
              position: 'absolute', width: '420px', height: '420px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(155,27,48,0.22) 0%, transparent 70%)',
              filter: 'blur(48px)',
            }} />
            <div style={{ position: 'relative', zIndex: 1, animation: 'float 5s ease-in-out infinite', width: '100%' }}>
              <img
                src={heroImg}
                alt="Marriage biodata template examples"
                style={{
                  width: '100%',
                  maxWidth: '100%',
                  borderRadius: '1rem',
                  boxShadow: '0 28px 70px rgba(0,0,0,0.6), 0 0 0 1px rgba(200,169,81,0.14)',
                  display: 'block',
                }}
              />
              {/* Floating card — top right */}
              <div style={{
                position: 'absolute', top: '-14px', right: '-14px',
                background: 'rgba(19,15,42,0.95)',
                border: '1px solid rgba(200,169,81,0.25)',
                borderRadius: '0.75rem', padding: '0.75rem 1rem',
                backdropFilter: 'blur(12px)',
                animation: 'float 4s ease-in-out 0.8s infinite',
                boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
              }}>
                <Stars />
                <div style={{ color: '#F1EFE7', fontSize: '0.75rem', fontWeight: 600, marginTop: '4px' }}>
                  Families across India
                </div>
              </div>
              {/* Floating card — bottom left */}
              <div style={{
                position: 'absolute', bottom: '-14px', left: '-14px',
                background: 'rgba(19,15,42,0.95)',
                border: '1px solid rgba(200,169,81,0.25)',
                borderRadius: '0.75rem', padding: '0.75rem 1rem',
                backdropFilter: 'blur(12px)',
                animation: 'float 4s ease-in-out 1.4s infinite',
                boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
              }}>
                <i className="fa-solid fa-palette" style={{ fontSize: '1.125rem', color: '#C8A951', display: 'block', marginBottom: '4px' }} />
                <div style={{ color: '#F1EFE7', fontSize: '0.75rem', fontWeight: 600 }}>
                  {templates.length} {templates.length === 1 ? 'Template' : 'Templates'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Templates ────────────────────────────────── */}
      <section className="page-section mesh-gradient">
        <div className="container-lg">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>Our Templates</h2>
            <p className="section-subtitle" style={{ margin: '0 auto' }}>
              Each template is designed for clarity and print quality. Click any one to get started.
            </p>
          </div>

          {/* Animated Carousel Track */}
          <div
            style={{
              overflow: 'hidden',
              padding: '0.75rem 0.25rem',
              margin: '-0.75rem -0.25rem',
            }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <div
              style={{
                display: 'flex',
                gap: '1.5rem',
                transform: `translateX(calc(-${carouselIndex} * ((100% + 1.5rem) / ${visibleCount})))`,
                transition: 'transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)',
                willChange: 'transform',
              }}
            >
              {templates.map((t) => (
                <div
                  key={t.id}
                  style={{
                    flex: `0 0 calc((100% - (${visibleCount} - 1) * 1.5rem) / ${visibleCount})`,
                    minWidth: `calc((100% - (${visibleCount} - 1) * 1.5rem) / ${visibleCount})`,
                    maxWidth: `calc((100% - (${visibleCount} - 1) * 1.5rem) / ${visibleCount})`,
                    boxSizing: 'border-box',
                  }}
                >
                  <TemplateCard template={t} onSelect={handleUseTemplate} />
                </div>
              ))}
            </div>
          </div>

          {/* Carousel nav */}
          {templates.length > visibleCount && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '1.75rem', alignItems: 'center' }}>
              <button
                onClick={() => setCarouselIndex(i => Math.max(0, i - 1))}
                disabled={carouselIndex === 0}
                aria-label="Previous template"
                style={{
                  width: '38px', height: '38px', borderRadius: '50%',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(200,169,81,0.2)',
                  color: carouselIndex === 0 ? '#4B5563' : '#C8A951',
                  cursor: carouselIndex === 0 ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.875rem', transition: 'all 0.2s',
                }}
              >
                <i className="fa-solid fa-chevron-left" />
              </button>
              {Array.from({ length: maxIndex + 1 }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCarouselIndex(i)}
                  aria-label={`Go to template slide ${i + 1}`}
                  style={{
                    width: carouselIndex === i ? '24px' : '8px',
                    height: '8px',
                    borderRadius: '999px',
                    border: 'none',
                    background: carouselIndex === i ? '#C8A951' : 'rgba(255,255,255,0.15)',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    padding: 0,
                  }}
                />
              ))}
              <button
                onClick={() => setCarouselIndex(i => Math.min(maxIndex, i + 1))}
                disabled={carouselIndex >= maxIndex}
                aria-label="Next template"
                style={{
                  width: '38px', height: '38px', borderRadius: '50%',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(200,169,81,0.2)',
                  color: carouselIndex >= maxIndex ? '#4B5563' : '#C8A951',
                  cursor: carouselIndex >= maxIndex ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.875rem', transition: 'all 0.2s',
                }}
              >
                <i className="fa-solid fa-chevron-right" />
              </button>
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Link to="/templates" className="btn-ghost">
              View all templates
              <i className="fa-solid fa-arrow-right icon-sm" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── How It Works ──────────────────────────────── */}
      <section className="page-section" style={{ background: 'var(--color-bg)' }}>
        <div className="container-lg">
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>How It Works</h2>
            <p className="section-subtitle" style={{ margin: '0 auto' }}>
              Three steps from start to done.
            </p>
          </div>

          <div className="hiw-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem' }}>
            {HOW_IT_WORKS.map((step, i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <div style={{
                  width: '72px', height: '72px', borderRadius: '50%',
                  background: 'rgba(155,27,48,0.12)',
                  border: '1px solid rgba(200,169,81,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 1.25rem',
                }}>
                  <i className={step.icon} style={{ fontSize: '1.625rem', color: '#C8A951' }} />
                </div>
                <div style={{
                  fontFamily: 'var(--font-family-display)',
                  fontSize: '0.6875rem', fontWeight: 700,
                  color: '#C8A951', letterSpacing: '0.1em',
                  textTransform: 'uppercase', marginBottom: '0.5rem',
                }}>
                  Step {step.num}
                </div>
                <h3 style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 600, fontSize: '1.125rem',
                  color: '#F1EFE7', marginBottom: '0.625rem',
                }}>
                  {step.title}
                </h3>
                <p style={{ color: '#6B7280', fontSize: '0.9375rem', lineHeight: 1.65 }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: '3rem' }}>
            <Link to="/create" className="btn-primary" style={{ fontSize: '1rem', padding: '0.875rem 2.25rem' }}>
              <i className="fa-solid fa-plus" />
              Get Started
            </Link>
          </div>
        </div>
      </section>

      {/* ── Features ──────────────────────────────────── */}
      <section className="page-section mesh-gradient">
        <div className="container-lg">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>What's Included</h2>
          </div>
          <div className="features-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem' }}>
            {features.map((f, i) => (
              <div
                key={i}
                className="glass-card"
                style={{ padding: '1.625rem', transition: 'all 0.25s' }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-3px)'
                  e.currentTarget.style.borderColor = 'rgba(200,169,81,0.3)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.borderColor = 'rgba(200,169,81,0.18)'
                }}
              >
                <div style={{
                  width: '48px', height: '48px', borderRadius: '12px',
                  background: 'rgba(155,27,48,0.15)',
                  border: '1px solid rgba(200,169,81,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: '1.125rem',
                }}>
                  <i className={f.icon} style={{ fontSize: '1.25rem', color: '#C8A951' }} />
                </div>
                <h3 style={{
                  fontFamily: 'var(--font-family-display)',
                  fontWeight: 600, fontSize: '1rem', color: '#F1EFE7', marginBottom: '0.5rem',
                }}>
                  {f.title}
                </h3>
                <p style={{ color: '#6B7280', fontSize: '0.9rem', lineHeight: 1.65 }}>
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ──────────────────────────────── */}
      <section className="page-section" style={{ background: 'var(--color-bg)' }}>
        <div className="container-lg">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>What People Say</h2>
            <div className="stars lg" style={{ justifyContent: 'center', marginBottom: '0.5rem' }}>
              {[1, 2, 3, 4, 5].map(i => <i key={i} className="fa-solid fa-star" />)}
            </div>
            <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>Rated 4.9 on average</p>
          </div>

          <div className="testimonials-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem' }}>
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="glass-card" style={{ padding: '1.625rem' }}>
                <Stars />
                <p style={{
                  color: '#D1D5DB', fontSize: '0.9375rem', lineHeight: 1.7,
                  margin: '0.875rem 0 1.25rem', fontStyle: 'italic',
                }}>
                  "{t.text}"
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: '38px', height: '38px', borderRadius: '50%',
                    background: t.color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.75rem', fontWeight: 700, color: '#fff', flexShrink: 0,
                  }}>
                    {t.avatar}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#F1EFE7' }}>{t.name}</div>
                    <div style={{ fontSize: '0.8125rem', color: '#6B7280' }}>{t.location} &middot; {t.date}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────── */}
      <section className="page-section mesh-gradient">
        <div className="container-md">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <h2 className="section-title" style={{ marginBottom: '0.75rem' }}>Common Questions</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {faqs.map((faq, i) => (
              <div key={i} className="glass-card" style={{ overflow: 'hidden' }}>
                <button
                  onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                  style={{
                    width: '100%', padding: '1.25rem 1.5rem',
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', gap: '1rem',
                    background: 'none', border: 'none', cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{
                    fontFamily: 'var(--font-family-display)',
                    fontWeight: 600, fontSize: '1rem', color: '#F1EFE7',
                  }}>
                    {faq.q}
                  </span>
                  <i
                    className={`fa-solid ${activeFaq === i ? 'fa-minus' : 'fa-plus'}`}
                    style={{
                      color: '#C8A951', fontSize: '0.875rem', flexShrink: 0,
                      transition: 'transform 0.2s',
                    }}
                  />
                </button>
                {activeFaq === i && (
                  <div style={{ padding: '0 1.5rem 1.25rem' }}>
                    <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', lineHeight: 1.75 }}>
                      {faq.a}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ─────────────────────────────────── */}
      <section style={{
        padding: '6rem 1.5rem',
        background: 'linear-gradient(135deg, rgba(155,27,48,0.2) 0%, var(--color-bg) 50%, rgba(200,169,81,0.08) 100%)',
        textAlign: 'center',
        borderTop: '1px solid rgba(200,169,81,0.08)',
      }}>
        <div className="container-md">
          <img src="/favicon.svg" alt="JodiMaker" style={{ width: '52px', height: '52px', margin: '0 auto 1.5rem', display: 'block' }} />
          <h2 style={{
            fontFamily: 'var(--font-family-display)',
            fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
            fontWeight: 800, color: '#F1EFE7',
            marginBottom: '1rem', lineHeight: 1.2,
          }}>
            Get Your Biodata Ready Today
          </h2>
          <p style={{
            color: '#9CA3AF', fontSize: '1.0625rem',
            margin: '0 auto 2.25rem', maxWidth: '40ch', lineHeight: 1.7,
          }}>
            Fill the form, pick a template, pay, and get your files. No account needed, no complicated steps.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/create" className="btn-primary" style={{ fontSize: '1rem', padding: '0.875rem 2.25rem' }}>
              <i className="fa-solid fa-plus" />
              Create Biodata
            </Link>
            <Link to="/templates" className="btn-outline" style={{ fontSize: '1rem', padding: '0.875rem 2.25rem' }}>
              Browse Templates
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

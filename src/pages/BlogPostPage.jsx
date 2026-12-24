import { useState } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import SEO from '../components/SEO'
import useToast from '../hooks/useToast'
import { getBlogPostBySlug, BLOG_POSTS } from '../data/blogPosts'

export default function BlogPostPage() {
  const { slug } = useParams()
  const post = getBlogPostBySlug(slug)
  const { toast } = useToast()
  const [openFaq, setOpenFaq] = useState(0) // Default open first FAQ

  if (!post) {
    return <Navigate to="/blog" replace />
  }

  const toggleFaq = (idx) => {
    setOpenFaq(openFaq === idx ? -1 : idx)
  }

  const handleShare = (platform) => {
    const url = encodeURIComponent(window.location.href)
    const text = encodeURIComponent(`Check out this guide: ${post.title}`)
    if (platform === 'whatsapp') {
      window.open(`https://api.whatsapp.com/send?text=${text}%20${url}`, '_blank')
    } else if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}`, '_blank')
    } else if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank')
    } else if (platform === 'copy') {
      navigator.clipboard.writeText(window.location.href)
      toast.success('Link copied to clipboard!')
    }
  }

  // Schema.org Structured Data
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    'headline': post.title,
    'description': post.description,
    'image': [post.coverImage],
    'datePublished': post.dateISO,
    'dateModified': post.dateISO,
    'author': [{
      '@type': 'Organization',
      'name': 'JodiMakers',
      'url': 'https://biodata-generator-eight.vercel.app',
    }],
    'publisher': {
      '@type': 'Organization',
      'name': 'JodiMakers',
      'logo': {
        '@type': 'ImageObject',
        'url': 'https://biodata-generator-eight.vercel.app/favicon.svg',
      },
    },
    'mainEntityOfPage': {
      '@type': 'WebPage',
      '@id': `https://biodata-generator-eight.vercel.app/blog/${post.slug}`,
    },
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    'mainEntity': post.faqs.map(faq => ({
      '@type': 'Question',
      'name': faq.question,
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': faq.answer,
      },
    })),
  }

  const otherPosts = BLOG_POSTS.filter(p => p.id !== post.id)

  return (
    <div style={{ minHeight: '80vh', padding: '2.5rem 1.5rem 6rem' }}>
      <SEO
        title={post.title}
        description={post.description}
        canonicalUrl={`https://biodata-generator-eight.vercel.app/blog/${post.slug}`}
        ogImage={post.coverImage}
        ogType="article"
        schema={{
          '@context': 'https://schema.org',
          '@graph': [articleSchema, faqSchema],
        }}
      />

      <article className="container-md" style={{ maxWidth: '840px', margin: '0 auto' }}>
        
        {/* Breadcrumb */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#9CA3AF', fontSize: '0.8125rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
          <Link to="/" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Home</Link>
          <span>/</span>
          <Link to="/blog" style={{ color: '#C8A951', textDecoration: 'none' }}>Blog</Link>
          <span>/</span>
          <span style={{ color: '#D1D5DB', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '300px' }}>
            {post.title}
          </span>
        </nav>

        {/* Category & Meta Header */}
        <div style={{ marginBottom: '1.25rem' }}>
          <span style={{
            display: 'inline-block',
            padding: '0.25rem 0.75rem',
            background: 'rgba(200, 169, 81, 0.12)',
            border: '1px solid rgba(200, 169, 81, 0.3)',
            borderRadius: '6px',
            color: '#C8A951',
            fontSize: '0.8125rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            marginBottom: '0.75rem',
          }}>
            {post.category}
          </span>

          <h1 style={{
            fontFamily: 'var(--font-family-display)',
            fontSize: 'clamp(1.75rem, 3.5vw, 2.65rem)',
            fontWeight: 800,
            color: '#F1EFE7',
            lineHeight: 1.25,
            marginBottom: '1rem',
          }}>
            {post.title}
          </h1>

          {/* Author & Meta Row */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            paddingBottom: '1.5rem',
            borderBottom: '1px solid rgba(200, 169, 81, 0.15)',
            flexWrap: 'wrap',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'rgba(155, 27, 48, 0.25)',
                border: '1px solid rgba(200, 169, 81, 0.4)',
                color: '#C8A951',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.85rem',
              }}>
                {post.author.avatar}
              </div>
              <div>
                <div style={{ color: '#F1EFE7', fontSize: '0.875rem', fontWeight: 600 }}>{post.author.name}</div>
                <div style={{ color: '#9CA3AF', fontSize: '0.75rem' }}>{post.date} • {post.readTime}</div>
              </div>
            </div>

            {/* Social Share Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <span style={{ color: '#6B7280', fontSize: '0.75rem', marginRight: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Share:</span>
              <button
                type="button"
                onClick={() => handleShare('whatsapp')}
                style={{
                  background: 'rgba(37, 211, 102, 0.15)',
                  border: '1px solid rgba(37, 211, 102, 0.35)',
                  color: '#25D366',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                }}
                title="Share on WhatsApp"
              >
                <i className="fa-brands fa-whatsapp" />
              </button>
              <button
                type="button"
                onClick={() => handleShare('facebook')}
                style={{
                  background: 'rgba(24, 119, 242, 0.15)',
                  border: '1px solid rgba(24, 119, 242, 0.35)',
                  color: '#1877F2',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                }}
                title="Share on Facebook"
              >
                <i className="fa-brands fa-facebook-f" />
              </button>
              <button
                type="button"
                onClick={() => handleShare('twitter')}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  color: '#F1EFE7',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                }}
                title="Share on X"
              >
                <i className="fa-brands fa-x-twitter" />
              </button>
              <button
                type="button"
                onClick={() => handleShare('copy')}
                style={{
                  background: 'rgba(200, 169, 81, 0.12)',
                  border: '1px solid rgba(200, 169, 81, 0.3)',
                  color: '#C8A951',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                }}
                title="Copy Link"
              >
                <i className="fa-solid fa-link" />
              </button>
            </div>
          </div>
        </div>

        {/* Featured Cover Image */}
        <figure style={{ margin: '0 0 2.5rem 0', borderRadius: '1rem', overflow: 'hidden', border: '1px solid rgba(200, 169, 81, 0.2)' }}>
          <img
            src={post.coverImage}
            alt={post.coverImageAlt}
            style={{ width: '100%', maxHeight: '440px', objectFit: 'cover', display: 'block' }}
          />
          <figcaption style={{
            padding: '0.65rem 1rem',
            background: 'rgba(19, 15, 42, 0.95)',
            color: '#9CA3AF',
            fontSize: '0.78rem',
            textAlign: 'center',
            borderTop: '1px solid rgba(255,255,255,0.06)',
          }}>
            {post.coverImageAlt} • Clean formatting ensures a strong, professional first impression.
          </figcaption>
        </figure>

        {/* ── Main Rich Content ──────────────────────── */}
        <div style={{
          color: '#D1D5DB',
          fontSize: '1.03rem',
          lineHeight: 1.8,
          display: 'flex',
          flexDirection: 'column',
          gap: '1.75rem',
        }}>

          {/* Intro lead paragraphs */}
          <p style={{ fontSize: '1.125rem', color: '#F1EFE7', lineHeight: 1.75, fontWeight: 400 }}>
            Most families already have the details a marriage biodata needs. The problem is a cluttered Word file with uneven spacing, mismatched fonts, and an awkward photo. A biodata PDF tool in the US and India can turn that rough draft into a clean PDF that is easy to share with relatives and matchmaking platforms.
          </p>

          <p>
            For Indian families, including those abroad, the biodata is often the first impression a family gets of a prospective match. Parents exchange it over WhatsApp or print it out. When the file is hard to read, the details get lost in the layout. Families in the US diaspora often look for a free biodata maker online that works like the tools used in India.
          </p>

          <div className="glass-card" style={{
            padding: '1.25rem 1.5rem',
            borderLeft: '4px solid #C8A951',
            background: 'rgba(200, 169, 81, 0.05)',
            borderRadius: '0 0.75rem 0.75rem 0',
          }}>
            <p style={{ color: '#F1EFE7', fontStyle: 'italic', margin: 0 }}>
              You do not need design skills or paid software. Free tools like Google Docs and Canva can reformat text, but they leave the biodata structure to you. Our <Link to="/" style={{ color: '#C8A951', fontWeight: 700, textDecoration: 'underline' }}>online biodata creator</Link>, JodiMaker, starts with marriage-ready templates, so you fill in the details and download a PDF or JPG.
            </p>
          </div>

          <p>
            Getting the format right changes how the biodata is read. Making a biodata PDF comes down to five steps: gather the existing details, choose a marriage-specific template, fill it cleanly, export the file, and keep an editable master copy for future updates. A PDF keeps the layout fixed, so the page looks the same on a phone and on paper.
          </p>

          {/* Section 2 */}
          <div style={{ marginTop: '1.5rem' }}>
            <h2 style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: '1.65rem',
              fontWeight: 700,
              color: '#F1EFE7',
              marginBottom: '1rem',
              paddingBottom: '0.5rem',
              borderBottom: '1px solid rgba(200, 169, 81, 0.2)',
            }}>
              Why a Clean Biodata PDF Gets Read Instead of Ignored
            </h2>

            <p style={{ marginBottom: '1.25rem' }}>
              A clean biodata PDF keeps the layout fixed on every phone, laptop, and printed sheet, so the family reads the profile instead of struggling with the file. Formatting problems obscure the facts: uneven margins, mixed fonts, and a misplaced photo make the reader work before they have seen the education or family background. Reformatting the same content removes that barrier and lets the details carry the proposal.
            </p>

            <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', margin: '1.5rem 0' }}>
              <div className="glass-card" style={{ padding: '1.25rem' }}>
                <div style={{ color: '#EF4444', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <i className="fa-solid fa-triangle-exclamation" /> Why Word Files Get Ignored
                </div>
                <p style={{ fontSize: '0.875rem', color: '#9CA3AF', margin: 0, lineHeight: 1.6 }}>
                  Word files with uneven margins shift on mobile WhatsApp viewers. Sections overlap or columns scatter, forcing readers to zoom and scroll.
                </p>
              </div>

              <div className="glass-card" style={{ padding: '1.25rem' }}>
                <div style={{ color: '#10B981', fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <i className="fa-solid fa-circle-check" /> What a Fixed PDF Signals
                </div>
                <p style={{ fontSize: '0.875rem', color: '#9CA3AF', margin: 0, lineHeight: 1.6 }}>
                  A fixed PDF tells the family the profile was prepared with care. Consistent alignment and typography make it ready to pass along to relatives.
                </p>
              </div>
            </div>

            <p>
              Reformatting the same content into a clean PDF changes how the proposal comes across without changing any facts. The same education, work, and family details look more credible when the layout is consistent and sections have clear spacing. For most families, this takes minutes with an online biodata creator, and the result is a document they are proud to forward.
            </p>
          </div>

          {/* Section 3 */}
          <div style={{ marginTop: '1.5rem' }}>
            <h2 style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: '1.65rem',
              fontWeight: 700,
              color: '#F1EFE7',
              marginBottom: '1rem',
              paddingBottom: '0.5rem',
              borderBottom: '1px solid rgba(200, 169, 81, 0.2)',
            }}>
              How a Biodata PDF Tool Works
            </h2>

            <p style={{ marginBottom: '1rem' }}>
              Free tools for reformatting a marriage biodata differ mainly in how much layout work they leave to you. A dedicated biodata PDF tool in the US or India starts with marriage-ready sections and exports a fixed PDF, while general document tools require you to set margins, headings, and the photo area yourself. The right choice depends on how much structure you are willing to build from scratch.
            </p>

            <p style={{ marginBottom: '1rem' }}>
              A biodata PDF tool handles the layout work that Word does poorly on marriage profiles. You enter details into a form or select a template, and the tool places personal information, education, work history, and family background into a structured layout. The output is a PDF arranged in the order a marriage biodata needs: photo, basic details, education, profession, and family information.
            </p>

            {/* Comparison Table */}
            <div style={{ margin: '2rem 0', overflowX: 'auto' }}>
              <h3 style={{ fontSize: '1.15rem', color: '#C8A951', fontWeight: 700, marginBottom: '0.75rem' }}>
                Tool Comparison: JodiMaker vs. Google Docs vs. Canva
              </h3>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                borderRadius: '0.75rem',
                overflow: 'hidden',
                background: 'rgba(19, 15, 42, 0.9)',
                border: '1px solid rgba(200, 169, 81, 0.25)',
                fontSize: '0.9rem',
              }}>
                <thead>
                  <tr style={{ background: 'rgba(200, 169, 81, 0.15)', borderBottom: '1px solid rgba(200, 169, 81, 0.3)' }}>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left', color: '#C8A951', fontWeight: 700 }}>Tool</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left', color: '#C8A951', fontWeight: 700 }}>Best For</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left', color: '#C8A951', fontWeight: 700 }}>Layout Work</th>
                    <th style={{ padding: '0.85rem 1rem', textAlign: 'left', color: '#C8A951', fontWeight: 700 }}>Output</th>
                  </tr>
                </thead>
                <tbody>
                  {post.comparisonTable.map((row, idx) => (
                    <tr
                      key={row.tool}
                      style={{
                        borderBottom: idx < post.comparisonTable.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
                        background: row.isFeatured ? 'rgba(155, 27, 48, 0.12)' : 'transparent',
                      }}
                    >
                      <td style={{ padding: '0.85rem 1rem', fontWeight: 700, color: row.isFeatured ? '#C8A951' : '#F1EFE7' }}>
                        {row.tool} {row.isFeatured && <span style={{ fontSize: '0.7rem', padding: '2px 6px', background: '#9B1B30', color: '#fff', borderRadius: '4px', marginLeft: '4px' }}>RECOMMENDED</span>}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', color: '#D1D5DB' }}>{row.bestFor}</td>
                      <td style={{ padding: '0.85rem 1rem', color: '#9CA3AF' }}>{row.layoutWork}</td>
                      <td style={{ padding: '0.85rem 1rem', color: '#F1EFE7', fontWeight: 600 }}>{row.output}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4: The 5 Steps */}
          <div style={{ marginTop: '1.5rem' }}>
            <h2 style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: '1.65rem',
              fontWeight: 700,
              color: '#F1EFE7',
              marginBottom: '1.5rem',
              paddingBottom: '0.5rem',
              borderBottom: '1px solid rgba(200, 169, 81, 0.2)',
            }}>
              The Five Steps to a Clean Biodata PDF
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {post.steps.map((item) => (
                <div
                  key={item.step}
                  className="glass-card"
                  style={{
                    padding: '1.5rem',
                    borderRadius: '1rem',
                    border: '1px solid rgba(200, 169, 81, 0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      background: '#9B1B30',
                      color: '#F1EFE7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontFamily: 'var(--font-family-display)',
                      fontSize: '1.1rem',
                      flexShrink: 0,
                    }}>
                      0{item.step}
                    </div>
                    <h3 style={{
                      fontFamily: 'var(--font-family-display)',
                      fontSize: '1.25rem',
                      fontWeight: 700,
                      color: '#C8A951',
                    }}>
                      {item.title}
                    </h3>
                  </div>

                  <p style={{ color: '#D1D5DB', fontSize: '0.95rem', lineHeight: 1.7, margin: 0 }}>
                    {item.desc}
                  </p>

                  {item.extraTip && (
                    <div style={{
                      marginTop: '0.35rem',
                      padding: '0.75rem 1rem',
                      background: 'rgba(200, 169, 81, 0.06)',
                      borderRadius: '6px',
                      borderLeft: '3px solid #C8A951',
                      fontSize: '0.875rem',
                      color: '#E5C76B',
                    }}>
                      <strong>💡 Expert Tip:</strong> {item.extraTip}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 5: Interactive FAQ Accordion */}
          <div style={{ marginTop: '2.5rem' }}>
            <h2 style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: '1.65rem',
              fontWeight: 700,
              color: '#F1EFE7',
              marginBottom: '1.25rem',
              paddingBottom: '0.5rem',
              borderBottom: '1px solid rgba(200, 169, 81, 0.2)',
            }}>
              Frequently Asked Questions
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {post.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx
                return (
                  <div
                    key={faq.question}
                    className="glass-card"
                    style={{
                      borderRadius: '0.75rem',
                      overflow: 'hidden',
                      border: isOpen ? '1px solid rgba(200, 169, 81, 0.4)' : '1px solid rgba(255, 255, 255, 0.08)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      style={{
                        width: '100%',
                        padding: '1.1rem 1.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        background: 'transparent',
                        border: 'none',
                        color: isOpen ? '#C8A951' : '#F1EFE7',
                        fontFamily: 'var(--font-family-display)',
                        fontSize: '1.05rem',
                        fontWeight: 600,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <span>{faq.question}</span>
                      <i className={`fa-solid fa-chevron-${isOpen ? 'up' : 'down'}`} style={{ color: '#C8A951', fontSize: '0.9rem' }} />
                    </button>

                    {isOpen && (
                      <div style={{
                        padding: '0 1.25rem 1.25rem',
                        color: '#9CA3AF',
                        fontSize: '0.9375rem',
                        lineHeight: 1.7,
                        borderTop: '1px solid rgba(255,255,255,0.05)',
                        paddingTop: '0.85rem',
                      }}>
                        {faq.answer}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* ── Call to Action Banner ──────────────────── */}
          <div style={{
            marginTop: '3rem',
            padding: '2.5rem 2rem',
            borderRadius: '1.25rem',
            background: 'linear-gradient(135deg, rgba(155, 27, 48, 0.25) 0%, rgba(200, 169, 81, 0.15) 100%)',
            border: '1px solid rgba(200, 169, 81, 0.35)',
            textAlign: 'center',
          }}>
            <h3 style={{
              fontFamily: 'var(--font-family-display)',
              fontSize: '1.75rem',
              fontWeight: 800,
              color: '#F1EFE7',
              marginBottom: '0.75rem',
            }}>
              Ready to Create Your Marriage Biodata?
            </h3>
            <p style={{ color: '#D1D5DB', maxWidth: '520px', margin: '0 auto 1.5rem', fontSize: '0.95rem' }}>
              Choose from our curated traditional and modern templates, fill your details in 5 minutes, and download a print-ready PDF and JPG.
            </p>
            <div style={{ display: 'flex', gap: '0.875rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/create" className="btn-primary" style={{ fontSize: '1rem', padding: '0.85rem 1.85rem' }}>
                <i className="fa-solid fa-plus" /> Create Your Biodata Now
              </Link>
              <Link to="/templates" className="btn-outline" style={{ fontSize: '1rem', padding: '0.85rem 1.85rem' }}>
                Browse Templates
              </Link>
            </div>
          </div>

        </div>

        {/* Back to Blog */}
        <div style={{ marginTop: '3.5rem', textAlign: 'center' }}>
          <Link
            to="/blog"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: '#C8A951',
              fontWeight: 600,
              fontSize: '0.9375rem',
              textDecoration: 'none',
            }}
          >
            <i className="fa-solid fa-arrow-left" /> Back to All Guides &amp; Articles
          </Link>
        </div>

      </article>
    </div>
  )
}

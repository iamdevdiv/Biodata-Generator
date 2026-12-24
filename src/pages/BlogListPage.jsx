import { useState } from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { BLOG_POSTS } from '../data/blogPosts'

export default function BlogListPage() {
  const [search, setSearch] = useState('')
  const [selectedCat, setSelectedCat] = useState('All')

  const categories = ['All', ...new Set(BLOG_POSTS.map(p => p.category))]

  const filteredPosts = BLOG_POSTS.filter(post => {
    const matchesCat = selectedCat === 'All' || post.category === selectedCat
    const matchesSearch = !search || 
      post.title.toLowerCase().includes(search.toLowerCase()) || 
      post.description.toLowerCase().includes(search.toLowerCase())
    return matchesCat && matchesSearch
  })

  const featured = BLOG_POSTS[0]

  return (
    <div style={{ minHeight: '80vh', padding: '3.5rem 1.5rem 6rem' }}>
      <SEO
        title="Marriage Biodata & Matrimonial Guides — JodiMakers Blog"
        description="Expert advice on creating marriage biodatas, matrimonial etiquette, formatting tips, and templates for Indian families."
        canonicalUrl="https://biodata-generator-eight.vercel.app/blog"
      />

      <div className="container-lg" style={{ maxWidth: '1140px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.35rem 0.85rem',
            background: 'rgba(200, 169, 81, 0.1)',
            border: '1px solid rgba(200, 169, 81, 0.25)',
            borderRadius: '999px',
            color: '#C8A951',
            fontSize: '0.8125rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: '1rem',
          }}>
            <i className="fa-solid fa-book-open" /> JodiMakers Editorial
          </span>

          <h1 className="section-title" style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)', marginBottom: '0.875rem' }}>
            Marriage Biodata Guides &amp; Resources
          </h1>
          <p className="section-subtitle" style={{ maxWidth: '640px', margin: '0 auto' }}>
            Practical advice, format standards, and expert step-by-step guides to help you present your profile with elegance and confidence.
          </p>
        </div>

        {/* Featured Post */}
        {featured && !search && selectedCat === 'All' && (
          <div style={{ marginBottom: '3.5rem' }}>
            <Link
              to={`/blog/${featured.slug}`}
              className="glass-card"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: '2rem',
                padding: '2rem',
                textDecoration: 'none',
                borderRadius: '1.25rem',
                border: '1px solid rgba(200, 169, 81, 0.25)',
                transition: 'all 0.3s ease',
                background: 'linear-gradient(135deg, rgba(155, 27, 48, 0.12) 0%, rgba(19, 15, 42, 0.85) 100%)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(200, 169, 81, 0.5)'
                e.currentTarget.style.transform = 'translateY(-3px)'
                e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.45)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'rgba(200, 169, 81, 0.25)'
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              {/* Image */}
              <div style={{
                position: 'relative',
                borderRadius: '0.875rem',
                overflow: 'hidden',
                aspectRatio: '16/10',
                background: '#130F2A',
              }}>
                <img
                  src={featured.coverImage}
                  alt={featured.coverImageAlt}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span style={{
                  position: 'absolute',
                  top: '1rem',
                  left: '1rem',
                  background: 'rgba(155, 27, 48, 0.9)',
                  color: '#F1EFE7',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  backdropFilter: 'blur(8px)',
                  letterSpacing: '0.04em',
                }}>
                  FEATURED GUIDE
                </span>
              </div>

              {/* Text info */}
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '0.75rem', fontSize: '0.8125rem', color: '#9CA3AF' }}>
                  <span style={{ color: '#C8A951', fontWeight: 600 }}>{featured.category}</span>
                  <span>•</span>
                  <span>{featured.date}</span>
                  <span>•</span>
                  <span><i className="fa-regular fa-clock" style={{ marginRight: '0.3rem' }} />{featured.readTime}</span>
                </div>

                <h2 style={{
                  fontFamily: 'var(--font-family-display)',
                  fontSize: 'clamp(1.25rem, 2.5vw, 1.75rem)',
                  fontWeight: 700,
                  color: '#F1EFE7',
                  lineHeight: 1.3,
                  marginBottom: '1rem',
                }}>
                  {featured.title}
                </h2>

                <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                  {featured.description}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <div style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      background: 'rgba(200, 169, 81, 0.15)',
                      border: '1px solid rgba(200, 169, 81, 0.3)',
                      color: '#C8A951',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                    }}>
                      {featured.author.avatar}
                    </div>
                    <div>
                      <div style={{ color: '#F1EFE7', fontSize: '0.8125rem', fontWeight: 600 }}>{featured.author.name}</div>
                      <div style={{ color: '#6B7280', fontSize: '0.75rem' }}>{featured.author.role}</div>
                    </div>
                  </div>

                  <span style={{
                    color: '#C8A951',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}>
                    Read Article <i className="fa-solid fa-arrow-right" />
                  </span>
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* Search & Filter bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '2rem',
          padding: '1rem 1.25rem',
          background: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid rgba(200, 169, 81, 0.15)',
          borderRadius: '0.875rem',
        }}>
          {/* Categories */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCat(cat)}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '6px',
                  border: '1px solid',
                  borderColor: selectedCat === cat ? '#C8A951' : 'rgba(255,255,255,0.08)',
                  background: selectedCat === cat ? 'rgba(200,169,81,0.15)' : 'transparent',
                  color: selectedCat === cat ? '#C8A951' : '#9CA3AF',
                  fontSize: '0.8125rem',
                  fontWeight: selectedCat === cat ? 700 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search box */}
          <div style={{ position: 'relative', minWidth: '240px' }}>
            <i className="fa-solid fa-magnifying-glass" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: '0.85rem' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search guides & articles..."
              className="form-input"
              style={{ paddingLeft: '2.25rem', fontSize: '0.85rem', height: '38px' }}
            />
          </div>
        </div>

        {/* Blog Post Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
          gap: '1.75rem',
        }}>
          {filteredPosts.map(post => (
            <article
              key={post.id}
              className="glass-card"
              style={{
                borderRadius: '1rem',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'rgba(200, 169, 81, 0.4)'
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 12px 30px rgba(0,0,0,0.35)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'rgba(200, 169, 81, 0.18)'
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              <Link to={`/blog/${post.slug}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ aspectRatio: '16/9', overflow: 'hidden', background: '#130F2A' }}>
                  <img
                    src={post.coverImage}
                    alt={post.coverImageAlt}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>

                <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem', fontSize: '0.78rem', color: '#9CA3AF' }}>
                    <span style={{ color: '#C8A951', fontWeight: 600 }}>{post.category}</span>
                    <span>•</span>
                    <span>{post.readTime}</span>
                  </div>

                  <h3 style={{
                    fontFamily: 'var(--font-family-display)',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    color: '#F1EFE7',
                    lineHeight: 1.35,
                    marginBottom: '0.75rem',
                  }}>
                    {post.title}
                  </h3>

                  <p style={{
                    color: '#9CA3AF',
                    fontSize: '0.875rem',
                    lineHeight: 1.55,
                    marginBottom: '1.25rem',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}>
                    {post.description}
                  </p>

                  <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <span style={{ color: '#6B7280', fontSize: '0.78rem' }}>{post.date}</span>
                    <span style={{ color: '#C8A951', fontSize: '0.8125rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      Read More <i className="fa-solid fa-arrow-right" style={{ fontSize: '0.75rem' }} />
                    </span>
                  </div>
                </div>
              </Link>
            </article>
          ))}
        </div>

        {filteredPosts.length === 0 && (
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <i className="fa-solid fa-magnifying-glass" style={{ fontSize: '2rem', color: '#C8A951', opacity: 0.5, marginBottom: '1rem' }} />
            <h3 style={{ color: '#F1EFE7', marginBottom: '0.5rem' }}>No articles found</h3>
            <p style={{ color: '#9CA3AF', fontSize: '0.9rem' }}>Try clearing your search filters or check back soon for new guides.</p>
          </div>
        )}
      </div>
    </div>
  )
}

import { useEffect } from 'react'
import usePublicSettings from '../hooks/usePublicSettings'

const DEFAULT_KEYWORDS = [
  'matrimonial services',
  'matchmaking platform',
  'marriage bureau',
  'find life partner',
  'online matrimony',
  'verified matrimonial profiles',
  'wedding matchmaking',
  'JodiMakers',
  'marriage biodata maker',
  'biodata generator for marriage',
  'marriage biodata format',
  'shaadi biodata maker',
  'matrimonial biodata online',
  'biodata for marriage pdf',
  'biodata template download',
  'indian marriage biodata format',
].join(', ')

function setMetaTag(name, content, isProperty = false) {
  if (!content) return
  const attr = isProperty ? 'property' : 'name'
  let el = document.head.querySelector(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(url) {
  if (!url) return
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', url)
}

export default function SEO({
  title,
  description,
  keywords,
  canonicalUrl,
  ogImage,
  ogType = 'website',
  noIndex = false,
  schema = null,
}) {
  const { siteTitle } = usePublicSettings()

  const domain = typeof window !== 'undefined' ? window.location.origin : 'https://biodata-generator-eight.vercel.app'
  const currentUrl = typeof window !== 'undefined' ? window.location.href : 'https://biodata-generator-eight.vercel.app'

  const formattedTitle = title
    ? `${title} | ${siteTitle || 'JodiMakers'}`
    : `${siteTitle || 'JodiMakers'} — Matrimonial Services & Marriage Biodata Generator`

  const metaDescription =
    description ||
    'Create beautiful marriage biodatas in minutes. Choose elegant templates, fill details, and download instant high-resolution PDF/JPG.'

  const metaKeywords = keywords || DEFAULT_KEYWORDS
  const finalCanonical = canonicalUrl || currentUrl
  const finalOgImage = ogImage || `${domain}/favicon.svg`
  const robotsDirective = noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'

  const schemaString = schema ? JSON.stringify(schema) : null

  useEffect(() => {
    // 1. Document title
    document.title = formattedTitle

    // 2. Standard Meta
    setMetaTag('description', metaDescription)
    setMetaTag('keywords', metaKeywords)
    setMetaTag('robots', robotsDirective)
    setCanonical(finalCanonical)

    // 3. Open Graph
    setMetaTag('og:title', formattedTitle, true)
    setMetaTag('og:description', metaDescription, true)
    setMetaTag('og:url', finalCanonical, true)
    setMetaTag('og:image', finalOgImage, true)
    setMetaTag('og:type', ogType, true)
    setMetaTag('og:site_name', siteTitle || 'JodiMakers', true)

    // 4. Twitter
    setMetaTag('twitter:card', 'summary_large_image')
    setMetaTag('twitter:title', formattedTitle)
    setMetaTag('twitter:description', metaDescription)
    setMetaTag('twitter:image', finalOgImage)

    // 5. Schema.org JSON-LD
    let scriptTag = document.querySelector('script#structured-seo-jsonld')
    if (schemaString) {
      if (!scriptTag) {
        scriptTag = document.createElement('script')
        scriptTag.id = 'structured-seo-jsonld'
        scriptTag.type = 'application/ld+json'
        document.head.appendChild(scriptTag)
      }
      scriptTag.textContent = schemaString
    } else if (scriptTag) {
      scriptTag.remove()
    }
  }, [
    formattedTitle,
    metaDescription,
    metaKeywords,
    robotsDirective,
    finalCanonical,
    finalOgImage,
    ogType,
    siteTitle,
    schemaString,
  ])

  return null
}

import { useEffect } from 'react'

interface SeoProps {
  title: string
  description?: string
}

const SITE_NAME = 'Parici ?'
const DEFAULT_DESCRIPTION =
  'Trouvez facilement concerts, expositions, spectacles et sorties à Paris.'

/** Creates or updates a meta tag in the <head>. */
function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  )
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/**
 * Per-page dynamic meta tags (SEO mitigation for a SPA, see docs/DEMARCHE.md §8).
 * Lightweight in-house hook with no dependency: each page overrides the current
 * title and description.
 */
export function Seo({ title, description = DEFAULT_DESCRIPTION }: SeoProps) {
  const fullTitle = `${title} — ${SITE_NAME}`

  useEffect(() => {
    document.title = fullTitle
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', fullTitle)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:type', 'website')
  }, [fullTitle, description])

  return null
}

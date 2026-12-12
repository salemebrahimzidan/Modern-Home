import { useEffect } from 'react'
import { storeConfig } from '../config/store'
import { absoluteUrl } from '../seo/structuredData'

export interface PageSeoOptions {
  title: string
  description?: string
  path?: string
  noindex?: boolean
  image?: string
  type?: 'website' | 'product'
  jsonLd?: Array<Record<string, unknown>>
}

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let meta = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute(attribute, key)
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', content)
}

function upsertLink(rel: string, href: string) {
  let link = document.head.querySelector(`link[rel="${rel}"]`)
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', rel)
    document.head.appendChild(link)
  }
  link.setAttribute('href', href)
}

export function usePageSeo(title: string, description?: string): void
export function usePageSeo(options: PageSeoOptions): void
export function usePageSeo(titleOrOptions: string | PageSeoOptions, description?: string): void {
  const options: PageSeoOptions =
    typeof titleOrOptions === 'string' ? { title: titleOrOptions, description } : titleOrOptions
  const jsonLdKey = JSON.stringify(options.jsonLd ?? [])

  useEffect(() => {
    const previousTitle = document.title
    document.title = `${options.title} | ${storeConfig.name}`

    const descriptionMeta = document.head.querySelector('meta[name="description"]')
    const previousDescription = descriptionMeta?.getAttribute('content') ?? null
    if (options.description) upsertMeta('name', 'description', options.description)

    const canonical = absoluteUrl(options.path ?? `${window.location.pathname}${window.location.search}`)
    upsertLink('canonical', canonical)
    upsertMeta('name', 'robots', options.noindex ? 'noindex, nofollow' : 'index, follow')

    upsertMeta('property', 'og:title', document.title)
    upsertMeta('property', 'og:description', options.description ?? previousDescription ?? '')
    upsertMeta('property', 'og:url', canonical)
    upsertMeta('property', 'og:type', options.type === 'product' ? 'product' : 'website')
    upsertMeta('property', 'og:locale', 'ar_EG')
    upsertMeta('property', 'og:site_name', storeConfig.name)
    if (options.image) upsertMeta('property', 'og:image', options.image)

    upsertMeta('name', 'twitter:card', options.image ? 'summary_large_image' : 'summary')
    upsertMeta('name', 'twitter:title', document.title)
    upsertMeta('name', 'twitter:description', options.description ?? previousDescription ?? '')
    if (options.image) upsertMeta('name', 'twitter:image', options.image)

    const existing = document.getElementById('page-jsonld')
    existing?.remove()
    const graph = JSON.parse(jsonLdKey) as Array<Record<string, unknown>>
    if (graph.length > 0) {
      const script = document.createElement('script')
      script.id = 'page-jsonld'
      script.type = 'application/ld+json'
      script.text = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
      document.head.appendChild(script)
    }

    return () => {
      document.title = previousTitle
      if (descriptionMeta && previousDescription !== null) {
        descriptionMeta.setAttribute('content', previousDescription)
      }
      document.getElementById('page-jsonld')?.remove()
    }
  }, [jsonLdKey, options.description, options.image, options.noindex, options.path, options.title, options.type])
}

import { storeConfig } from '../config/store'

export const SITE = storeConfig.siteUrl.replace(/\/$/, '')

export function absoluteUrl(path: string): string {
  if (path.startsWith('http')) return path
  return `${SITE}${path.startsWith('/') ? path : `/${path}`}`
}

export function plainText(value: string): string {
  return value.replace(/[*_#]/g, '').replace(/\s+/g, ' ').trim()
}

export function clipText(value: string, limit: number): string {
  const text = plainText(value)
  if (text.length <= limit) return text
  const sliced = text.slice(0, limit)
  const space = sliced.lastIndexOf(' ')
  return `${(space > limit * 0.6 ? sliced.slice(0, space) : sliced).trim()}…`
}

export function productSeoTitle(name: string, price: number): string {
  const withPrice = `${name} بسعر ${Math.round(price).toLocaleString('ar-EG')} جنيه`
  return withPrice.length <= 70 ? withPrice : name
}

export function productSeoDescription(input: {
  name: string
  description: string
  category: string
  price: number
  inStock: boolean
}): string {
  const price = Math.round(input.price).toLocaleString('ar-EG')
  const stock = input.inStock ? 'ومتوفرة للطلب' : 'وغير متوفرة حاليًا'
  const facts = `${input.name} من ${input.category || 'أدوات المطبخ'} بسعر ${price} جنيه مصري، ${stock} من Modern Home.`
  const body = plainText(input.description)
  if (!body) return clipText(facts, 170)
  return clipText(`${body} ${facts}`, 170)
}

export function productJsonLd(input: {
  name: string
  description: string
  url: string
  images: string[]
  price: number
  inStock: boolean
}): Record<string, unknown> {
  const images = input.images.filter((image) => image.startsWith('http'))
  return {
    '@type': 'Product',
    name: input.name,
    description: input.description,
    ...(images.length > 0 ? { image: images.slice(0, 6) } : {}),
    offers: {
      '@type': 'Offer',
      url: input.url,
      priceCurrency: 'EGP',
      price: input.price.toFixed(2),
      availability: input.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: storeConfig.name },
    },
  }
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function websiteJsonLd(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    name: storeConfig.name,
    url: SITE,
    inLanguage: 'ar-EG',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE}/products?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export function itemListJsonLd(
  name: string,
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@type': 'ItemList',
    name,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  }
}

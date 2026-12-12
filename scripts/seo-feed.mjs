import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE, clip, isInStock, loadEnv, productCopy } from './seo-data.mjs'

const staticPages = [
  ['/', '1.0'],
  ['/products', '0.9'],
  ['/categories', '0.7'],
  ['/offers', '0.7'],
  ['/about', '0.5'],
  ['/contact', '0.5'],
]

export function renderSitemap(products, categories) {
  const urls = [
    ...staticPages.map(([path, priority]) => loc(path, priority)),
    ...categories.map((category) => loc(`/categories/${encodeURIComponent(category.slug)}`, '0.6')),
    ...products.map((product) =>
      loc(`/products/${encodeURIComponent(product.slug)}`, '0.8', dateOnly(product.createdAt)),
    ),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

export function renderMerchant(products) {
  const items = products
    .map((product) => {
      const copy = productCopy(product)
      const image = product.imageUrls.find(isPublicImage)
      const availability = isInStock(product) ? 'in_stock' : 'out_of_stock'
      return `    <item>
      <g:id>${escapeXml(product.id)}</g:id>
      <g:title>${escapeXml(product.name)}</g:title>
      <g:description>${escapeXml(copy.description)}</g:description>
      <g:link>${escapeXml(`${SITE}/products/${encodeURIComponent(product.slug)}`)}</g:link>
      ${image ? `<g:image_link>${escapeXml(image)}</g:image_link>` : ''}
      <g:availability>${availability}</g:availability>
      <g:price>${money(product.price)} EGP</g:price>
      <g:condition>new</g:condition>
      <g:identifier_exists>false</g:identifier_exists>
      <g:brand>Modern Home</g:brand>
    </item>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Modern Home</title>
    <link>${SITE}</link>
    <description>${escapeXml(clip('أدوات منزلية وأدوات مطبخ من Modern Home بالجنيه المصري.', 160))}</description>
${items}
  </channel>
</rss>
`
}

export function renderRobots() {
  return `User-agent: *
Allow: /
Disallow: /cart
Disallow: /login
Disallow: /register
Disallow: /account
Disallow: /my-orders
Disallow: /order/

Sitemap: ${SITE}/sitemap.xml
`
}

export function ensureEnv() {
  const root = fileURLToPath(new URL('..', import.meta.url))
  loadEnv(resolve(root))
}

export function xmlResponse(body) {
  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=60',
    },
  })
}

export function isPublicImage(url) {
  if (!url || !/^https:\/\//i.test(url)) return false
  if (/[?&]token=|\/object\/sign\/|expires=/i.test(url)) return false
  return true
}

function money(value) {
  const amount = Number(value)
  return (Number.isFinite(amount) ? amount : 0).toFixed(2)
}

function loc(path, priority, lastmod) {
  return [
    '  <url>',
    `    <loc>${escapeXml(`${SITE}${path}`)}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : '',
    `    <priority>${priority}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n')
}

function dateOnly(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

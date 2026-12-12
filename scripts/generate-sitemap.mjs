import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SITE = 'https://modernhome1311.com'
const root = resolve(import.meta.dirname, '..')

loadEnv(resolve(root, '.env.local'))
loadEnv(resolve(root, '.env'))

const staticPages = [
  { path: '/', priority: '1.0' },
  { path: '/products', priority: '0.9' },
  { path: '/categories', priority: '0.7' },
  { path: '/offers', priority: '0.7' },
  { path: '/about', priority: '0.5' },
  { path: '/contact', priority: '0.5' },
]

const products = await fetchRows('products', 'slug,created_at', 'is_visible=eq.true&order=created_at.desc')
const categories = await fetchRows('categories', 'slug', 'order=sort_order.asc')

const urls = [
  ...staticPages.map((page) => entry(page.path, { priority: page.priority })),
  ...categories
    .filter((category) => category.slug)
    .map((category) =>
      entry(`/products?category=${encodeURIComponent(category.slug)}`, { priority: '0.6' }),
    ),
  ...products
    .filter((product) => product.slug)
    .map((product) =>
      entry(`/products/${encodeURIComponent(product.slug)}`, {
        priority: '0.8',
        lastmod: dateOnly(product.created_at),
      }),
    ),
]

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`

writeFileSync(resolve(root, 'public/sitemap.xml'), xml, 'utf8')
console.log(`sitemap.xml: ${urls.length} urls`)

async function fetchRows(table, select, query) {
  const url = process.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Add them to .env.local.')
  }

  const response = await fetch(`${url}/rest/v1/${table}?select=${select}&${query}`, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
    },
  })
  if (!response.ok) {
    throw new Error(`Could not load ${table} for the sitemap (${response.status}).`)
  }
  return response.json()
}

function entry(path, { priority, lastmod }) {
  const loc = `${SITE}${path === '/' ? '/' : path}`
  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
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
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function loadEnv(file) {
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = value
  }
}

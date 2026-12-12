import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export const SITE = 'https://modernhome1311.com'

const STORAGE_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/i

export function loadEnv(root) {
  for (const name of ['.env.local', '.env']) {
    const file = resolve(root, name)
    if (!existsSync(file)) continue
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
}

function plain(value) {
  return String(value ?? '')
    .replace(/[*_#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function money(value) {
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : 0
}

function sellableStock(value) {
  const stock = Number(value)
  return Number.isFinite(stock) && stock > 0 ? stock : 0
}

export async function loadCatalog() {
  const url = process.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Missing Supabase env for SEO generation.')
  const headers = { apikey: key, Authorization: `Bearer ${key}` }

  const [categoryRows, productRows] = await Promise.all([
    fetchJson(`${url}/rest/v1/categories?select=id,slug,name_ar,description_ar&order=sort_order.asc`, headers),
    fetchJson(
      `${url}/rest/v1/products?select=id,slug,name_ar,description_ar,price_egp,compare_at_price_egp,category_id,created_at,is_visible,product_variants(price_egp,stock_quantity,is_active),product_images(image_url,is_primary,sort_order)&is_visible=eq.true&order=created_at.desc`,
      headers,
    ),
  ])

  const categories = categoryRows.filter((row) => row.slug)
  const products = productRows.filter((row) => row.slug).map((row) => mapProduct(row, categories))
  const used = new Set(products.map((product) => product.categoryId))
  const activeCategories = categories.filter((category) => used.has(category.id))
  for (const product of products) {
    product.imageUrls = product.imagePaths.map(stableImageUrl).filter(Boolean)
  }
  return { products, categories: activeCategories }
}

export function stableImageUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  if (!STORAGE_PATH.test(path)) return ''
  return `${SITE}/media/product-images/${path}`
}

export function isInStock(product) {
  const stock = Number(product.stock)
  return Number.isFinite(stock) && stock > 0
}

function mapProduct(row, categories) {
  const base = money(row.price_egp)
  const variants = (row.product_variants ?? []).filter((variant) => variant.is_active)
  const prices = variants.map((variant) => money(variant.price_egp) || base)
  const price = prices.length > 0 ? Math.min(...prices) : base
  const stock = variants.reduce((sum, variant) => sum + sellableStock(variant.stock_quantity), 0)
  const category = categories.find((item) => item.id === row.category_id)
  const images = [...(row.product_images ?? [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order,
  )
  return {
    id: row.id,
    slug: row.slug,
    name: plain(row.name_ar),
    description: plain(row.description_ar),
    price,
    stock,
    categoryId: row.category_id,
    categorySlug: category?.slug ?? '',
    categoryName: plain(category?.name_ar),
    createdAt: row.created_at,
    imagePaths: images.map((image) => image.image_url).filter(Boolean),
    imageUrls: [],
  }
}

async function fetchJson(url, headers) {
  const response = await fetch(url, { headers })
  if (!response.ok) throw new Error(`SEO data request failed (${response.status})`)
  return response.json()
}

export function clip(value, limit) {
  const text = plain(value)
  if (text.length <= limit) return text
  const sliced = text.slice(0, limit)
  const space = sliced.lastIndexOf(' ')
  return `${(space > limit * 0.6 ? sliced.slice(0, space) : sliced).trim()}…`
}

export function productCopy(product) {
  const price = Math.round(product.price).toLocaleString('ar-EG')
  const stock = isInStock(product) ? 'ومتوفرة للطلب' : 'وغير متوفرة حاليًا'
  const facts = `${product.name} من ${product.categoryName || 'أدوات المطبخ'} بسعر ${price} جنيه مصري، ${stock} من Modern Home.`
  const description = product.description ? clip(`${product.description} ${facts}`, 170) : clip(facts, 170)
  const withPrice = `${product.name} بسعر ${price} جنيه`
  const title = withPrice.length <= 70 ? withPrice : product.name
  return { title, description }
}

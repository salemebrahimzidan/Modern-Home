import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { SITE, isInStock, loadCatalog, loadEnv, productCopy } from './seo-data.mjs'

const root = resolve(import.meta.dirname, '..')
loadEnv(root)
const { products, categories } = await loadCatalog()
const template = readFileSync(resolve(root, 'dist/index.html'), 'utf8')
rmSync(resolve(root, 'dist/products'), { recursive: true, force: true })
rmSync(resolve(root, 'dist/categories'), { recursive: true, force: true })

const pages = [
  page('/', 'أدوات منزلية وأدوات مطبخ في مصر', 'معرض متخصص في أدوات ومستلزمات المطبخ: أواني طهي، أدوات تحضير، تخزين، خَبز وتقديم — جودة عملية وأسعار واضحة.', 'website', [
    websiteNode(),
  ]),
  page('/products', 'شراء أدوات منزلية أونلاين', 'شراء أدوات منزلية أونلاين، مع السعر بالجنيه المصري وحالة التوفر الفعلية.', 'website', [
    breadcrumb([{ name: 'المنتجات', path: '/products' }]),
  ]),
  page('/categories', 'أقسام الأدوات المنزلية', 'مستلزمات البيت وأدوات المطبخ حسب الأقسام المتوفرة في المتجر.', 'website', [
    breadcrumb([{ name: 'الأقسام', path: '/categories' }]),
  ]),
  page('/offers', 'عروض أدوات المطبخ', 'أسعار مخفّضة على أدوات المطبخ المتوفرة الآن، بالجنيه المصري.', 'website'),
  page('/about', 'من نحن', 'معرض متخصص في أدوات ومستلزمات المطبخ: أواني طهي، أدوات تحضير، تخزين، خَبز وتقديم — جودة عملية وأسعار واضحة.', 'website'),
  page('/contact', 'تواصل معنا', 'تواصل مع معرض Modern Home لأدوات المطبخ عبر الهاتف أو واتساب.', 'website'),
  ...categories.map((category) =>
    page(
      `/categories/${category.slug}`,
      category.name_ar,
      category.description_ar?.trim() || `تسوّق ${category.name_ar} من الأدوات المتوفرة في Modern Home، بالسعر بالجنيه المصري.`,
      'website',
      [
        breadcrumb([
          { name: 'الأقسام', path: '/categories' },
          { name: category.name_ar, path: `/categories/${category.slug}` },
        ]),
        {
          '@type': 'ItemList',
          name: category.name_ar,
          itemListElement: products
            .filter((product) => product.categoryId === category.id)
            .map((product, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: product.name,
              url: `${SITE}/products/${encodeURIComponent(product.slug)}`,
            })),
        },
      ],
    ),
  ),
  ...products.map((product) => {
    const copy = productCopy(product)
    const url = `${SITE}/products/${encodeURIComponent(product.slug)}`
    return page(urlPath(product), copy.title, copy.description, 'product', [
      {
        '@type': 'Product',
        name: product.name,
        description: copy.description,
        ...(product.imageUrls.length > 0 ? { image: product.imageUrls.slice(0, 6) } : {}),
        offers: {
          '@type': 'Offer',
          url,
          priceCurrency: 'EGP',
          price: product.price.toFixed(2),
          availability: isInStock(product) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@type': 'Organization', name: 'Modern Home' },
        },
      },
      breadcrumb([
        { name: 'المنتجات', path: '/products' },
        ...(product.categorySlug
          ? [{ name: product.categoryName, path: `/categories/${product.categorySlug}` }]
          : []),
        { name: product.name, path: `/products/${product.slug}` },
      ]),
    ], product.imageUrls[0])
  }),
]

for (const entry of pages) {
  const file = resolve(root, 'dist', entry.file)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, render(template, entry), 'utf8')
}

console.log(`prerendered ${pages.length} html files`)

function urlPath(product) {
  return `/products/${product.slug}`
}

function page(path, title, description, type, jsonLd = [], image) {
  const file = path === '/' ? 'index.html' : `${path.replace(/^\//, '')}.html`
  return { path, file, title, description, type, jsonLd, image }
}

function render(html, entry) {
  const title = `${entry.title} | Modern Home`
  const canonical = `${SITE}${entry.path === '/' ? '/' : entry.path}`
  let next = html.replace(/<!-- seo:start -->[\s\S]*?<!-- seo:end -->\n?/g, '')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeAttr(entry.description)}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeAttr(title)}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeAttr(entry.description)}" />`,
    )
  const extra = [
    `<link rel="canonical" href="${escapeAttr(canonical)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<meta property="og:url" content="${escapeAttr(canonical)}" />`,
    `<meta property="og:type" content="${entry.type === 'product' ? 'product' : 'website'}" />`,
    `<meta property="og:site_name" content="Modern Home" />`,
    entry.image ? `<meta property="og:image" content="${escapeAttr(entry.image)}" />` : '',
    `<meta name="twitter:card" content="${entry.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(entry.description)}" />`,
    entry.image ? `<meta name="twitter:image" content="${escapeAttr(entry.image)}" />` : '',
    entry.jsonLd?.length
      ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': entry.jsonLd }).replaceAll('<', '\\u003c')}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ')
  return next.replace('</head>', `    <!-- seo:start -->\n    ${extra}\n    <!-- seo:end -->\n  </head>`)
}

function websiteNode() {
  return {
    '@type': 'WebSite',
    name: 'Modern Home',
    url: SITE,
    inLanguage: 'ar-EG',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE}/products?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

function breadcrumb(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE}${item.path}`,
    })),
  }
}

function escapeHtml(value) {
  return escapeAttr(value)
}

function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
}

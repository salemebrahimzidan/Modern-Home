import { ChevronDown, ChevronUp, Minus, Plus, ShoppingCart } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import EmptyState from '../components/common/EmptyState'
import Button from '../components/common/Button'
import Loading from '../components/common/Loading'
import ProductGallery from '../components/products/ProductGallery'
import ProductGrid from '../components/products/ProductGrid'
import { useCatalog } from '../context/CatalogContext'
import { useCart } from '../hooks/useCart'
import { useLocale } from '../hooks/useLocale'
import { usePageSeo } from '../hooks/usePageSeo'
import { localized } from '../i18n/types'
import type { ProductImage } from '../types/product'
import { activeVariants, getCategoryName, getRelatedProducts, variantUnitPrice } from '../services/catalog'
import { stableProductImageUrl } from '../services/productImages'
import {
  absoluteUrl,
  breadcrumbJsonLd,
  productJsonLd,
  productSeoDescription,
  productSeoTitle,
} from '../seo/structuredData'
import { formatCurrency } from '../utils/currency'
import { getProductDiscount, getProductPath } from '../utils/product'

export default function ProductDetails() {
  const { slug } = useParams()
  const { locale, t } = useLocale()
  const { addToCart } = useCart()
  const { products, categories, ready } = useCatalog()
  const product = ready ? (products.find((item) => item.slug === slug) ?? null) : undefined
  const sellable = useMemo(() => (product ? activeVariants(product) : []), [product])
  const colors = useMemo(() => [...new Set(sellable.map((variant) => variant.color))], [sellable])
  const [selection, setSelection] = useState<{ productId: string; color: string; size: string } | null>(
    null,
  )
  const [quantityState, setQuantityState] = useState({ productId: '', quantity: 1 })
  const quantity = quantityState.productId === product?.id ? quantityState.quantity : 1
  const setQuantity = (update: number | ((current: number) => number)) => {
    if (!product) return
    setQuantityState((current) => {
      const base = current.productId === product.id ? current.quantity : 1
      const next = typeof update === 'function' ? update(base) : update
      return { productId: product.id, quantity: next }
    })
  }
  const chosen = selection?.productId === product?.id ? selection : null
  const color = chosen?.color ?? sellable[0]?.color ?? ''
  const size = chosen?.size ?? sellable.find((variant) => variant.color === color)?.size ?? ''

  const sizes = sellable.filter((variant) => variant.color === color)
  const variant = sizes.find((item) => item.size === size) ?? sizes[0]
  const unitPrice = product && variant ? variantUnitPrice(product.basePrice, variant) : product?.price ?? 0
  const stock = variant?.stock ?? 0

  const productName = product ? localized(product.name, locale) : undefined
  const productDescription = product ? localized(product.description, locale) : undefined
  const categoryName = product ? getCategoryName(categories, product.categoryId, locale) : ''
  const category = product ? categories.find((item) => item.id === product.categoryId) : undefined
  const productPath = product ? getProductPath(product) : `/products/${slug ?? ''}`
  const seoImages = product
    ? product.gallery.map((image) => stableProductImageUrl(image.path)).filter((url) => url.startsWith('https://'))
    : []
  const seoDescription = product
    ? productSeoDescription({
        name: productName ?? '',
        description: productDescription ?? '',
        category: categoryName,
        price: unitPrice,
        inStock: stock > 0,
      })
    : t('product.detailsFallback')

  usePageSeo({
    title: product ? productSeoTitle(productName ?? '', unitPrice) : t('product.detailsSeo'),
    description: seoDescription,
    path: productPath,
    noindex: ready && !product,
    image: seoImages[0],
    type: 'product',
    jsonLd: product
      ? [
          productJsonLd({
            name: productName ?? '',
            description: seoDescription,
            url: absoluteUrl(productPath),
            images: seoImages,
            price: unitPrice,
            inStock: stock > 0,
          }),
          breadcrumbJsonLd([
            { name: t('nav.products'), path: '/products' },
            ...(category ? [{ name: categoryName, path: `/categories/${category.slug}` }] : []),
            { name: productName ?? '', path: productPath },
          ]),
        ]
      : undefined,
  })

  if (!ready || product === undefined) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <Loading label={t('common.loadingProduct')} />
      </div>
    )
  }

  if (!product) {
    return (
      <EmptyState
        title={t('product.notFoundTitle')}
        description={t('product.notFoundDescription')}
        actionLabel={t('common.viewAllProducts')}
        actionTo="/products"
      />
    )
  }

  const related = getRelatedProducts(products, product, 4)
  const discount = getProductDiscount({ ...product, price: unitPrice })
  const inStock = stock > 0
  const specEntries = product.specifications ?? []

  return (
    <section className="product-detail mx-auto max-w-[1232px] px-4 py-10 sm:px-6">
      <nav className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted" aria-label="breadcrumb">
        <Link to="/products" className="hover:text-accent">
          {t('nav.products')}
        </Link>
        {category ? (
          <>
            <span>/</span>
            <Link to={`/categories/${category.slug}`} className="hover:text-accent">
              {categoryName}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="min-w-0 break-words">{productName}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <ProductGallery key={color} images={imagesForColor(product.gallery, color)} alt={productName!} />
        </div>

        <div>
          <p className="text-sm text-accent">{getCategoryName(categories, product.categoryId, locale)}</p>
          <h1 className="mt-2 font-display text-3xl font-medium leading-tight sm:text-4xl">{productName}</h1>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-2xl font-bold text-accent">{formatCurrency(unitPrice, locale)}</span>
            {product.oldPrice && product.oldPrice > unitPrice ? (
              <span className="text-muted line-through">{formatCurrency(product.oldPrice, locale)}</span>
            ) : null}
            {discount ? (
              <span className="rounded-full bg-warn px-2.5 py-1 text-xs font-semibold text-white">
                {t('common.discount', { percent: discount })}
              </span>
            ) : null}
          </div>

          <ProductDescription key={product.id} text={productDescription ?? ''} />

          {colors.length > 0 ? (
            <div className="mt-6">
              <p className="text-sm font-medium text-ink">{t('product.color')}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {colors.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      const next = sellable.find((item) => item.color === option)
                      setSelection({ productId: product.id, color: option, size: next?.size ?? '' })
                      setQuantity(1)
                    }}
                    aria-pressed={option === color}
                    className={optionButtonClass(option === color)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <p className={`mt-4 text-sm font-medium ${inStock ? 'text-success' : 'text-danger'}`}>
            {inStock ? t('product.inStock', { count: stock }) : t('product.outOfStock')}
          </p>

          <div className="purchase-actions mt-4 flex flex-nowrap items-center gap-2 sm:gap-3">
            {sizes.length > 0 ? (
              <div
                className="flex max-w-[42%] min-w-0 shrink-0 gap-2 overflow-x-auto"
                role="group"
                aria-label={t('product.size')}
              >
                {sizes.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setSelection({ productId: product.id, color, size: option.size })
                      setQuantity(1)
                    }}
                    aria-pressed={option.size === (variant?.size ?? size)}
                    className={`${optionButtonClass(option.size === (variant?.size ?? size))} shrink-0 whitespace-nowrap`}
                  >
                    {option.size}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="inline-flex shrink-0 items-center rounded-xl border border-mist">
              <button
                type="button"
                className="p-3 hover:bg-mist"
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                aria-label={t('product.decreaseQty')}
              >
                <Minus size={16} />
              </button>
              <span className="min-w-8 text-center">{quantity}</span>
              <button
                type="button"
                className="p-3 hover:bg-mist"
                onClick={() => setQuantity((current) => Math.min(stock || 1, current + 1))}
                aria-label={t('product.increaseQty')}
                disabled={!inStock}
              >
                <Plus size={16} />
              </button>
            </div>

            <Button
              size="lg"
              className="min-w-0 flex-1 px-4 sm:px-6"
              disabled={!inStock || !variant}
              onClick={() => variant && addToCart(product, quantity, variant.id)}
            >
              <ShoppingCart size={18} className="shrink-0" />
              <span className="truncate">{t('common.addToCartLong')}</span>
            </Button>
          </div>

          {specEntries.length > 0 ? (
            <div className="specs-table mt-8">
              <h2 className="bg-paper px-4 py-3 font-display text-lg font-semibold">{t('product.specs')}</h2>
              <dl>
                {specEntries.map((spec, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-1 border-t border-mist px-4 py-3 text-sm sm:grid-cols-2 sm:gap-3"
                  >
                    <dt className="text-muted">{localized(spec.label, locale)}</dt>
                    <dd className="min-w-0 font-medium break-words">{localized(spec.value, locale)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>
      </div>

      {related.length > 0 ? (
        <div className="mt-16">
          <h2 className="mb-6 font-display text-2xl font-bold">{t('product.related')}</h2>
          <ProductGrid products={related} />
        </div>
      ) : null}
    </section>
  )
}

const DESCRIPTION_LIMIT = 300

/** Collapse admin padding spaces/newlines so they don't fake a long description or cut content. */
function normalizeDescription(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function compactDescription(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function previewText(text: string, limit: number): string {
  const slice = compactDescription(text).slice(0, limit)
  const sentenceAt = Math.max(
    slice.lastIndexOf('.'),
    slice.lastIndexOf('،'),
    slice.lastIndexOf('؟'),
    slice.lastIndexOf('!'),
  )
  const spaceAt = slice.lastIndexOf(' ')
  const minBreak = Math.floor(limit * 0.6)
  const breakAt = sentenceAt >= minBreak ? sentenceAt : spaceAt
  const cut = breakAt >= minBreak ? slice.slice(0, breakAt) : slice
  return `${cut.trimEnd()}…`
}

function ProductDescription({ text }: { text: string }) {
  const { t } = useLocale()
  const [expanded, setExpanded] = useState(false)
  const cleaned = normalizeDescription(text)
  const long = compactDescription(cleaned).length > DESCRIPTION_LIMIT
  const visible = long && !expanded ? previewText(cleaned, DESCRIPTION_LIMIT) : cleaned

  return (
    <div className="mt-5">
      <p className={`leading-8 text-muted ${long && !expanded ? '' : 'whitespace-pre-line'}`}>{visible}</p>
      {long ? (
        <button
          type="button"
          className="mt-3 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 font-['Cairo',var(--font-sans)] text-sm font-semibold text-slate-900 transition hover:border-slate-300 hover:bg-slate-50"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? t('product.readLess') : t('product.readMore')}
          {expanded ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
        </button>
      ) : null}
    </div>
  )
}

function optionButtonClass(selected: boolean) {
  return [
    "inline-flex items-center justify-center rounded-full border px-4 py-2 font-['Cairo',var(--font-sans)] text-sm font-semibold transition",
    selected
      ? 'border-[#e11d48] bg-[#e11d48] text-white shadow-[0_8px_18px_rgba(225,29,72,0.28)]'
      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50',
  ].join(' ')
}

function imagesForColor(gallery: ProductImage[], color: string): string[] {
  const images = gallery.filter((image) => image.url)
  if (!images.some((image) => image.color)) return images.map((image) => image.url)
  const matched = images.filter((image) => image.color === color)
  const shared = images.filter((image) => !image.color)
  const visible = matched.length > 0 ? [...matched, ...shared] : shared.length > 0 ? shared : images
  return visible.map((image) => image.url)
}

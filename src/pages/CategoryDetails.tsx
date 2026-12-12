import { useMemo } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import CatalogBrowser, { type CatalogQuery } from '../components/products/CatalogBrowser'
import EmptyState from '../components/common/EmptyState'
import { useCatalog } from '../context/CatalogContext'
import { useLocale } from '../hooks/useLocale'
import { usePageSeo } from '../hooks/usePageSeo'
import { localized } from '../i18n/types'
import { filterAndSortProducts, getCategoryBySlug } from '../services/catalog'
import { breadcrumbJsonLd, itemListJsonLd } from '../seo/structuredData'
import type { ProductSortOption } from '../types/product'
import { getProductPath } from '../utils/product'

const sortValues: ProductSortOption[] = ['newest', 'price-asc', 'price-desc', 'featured', 'bestsellers']

function parseSort(value: string | null): ProductSortOption {
  if (value && sortValues.includes(value as ProductSortOption)) return value as ProductSortOption
  return 'newest'
}

export default function CategoryDetails() {
  const { slug = '' } = useParams()
  const { locale, t } = useLocale()
  const { products, categories, ready } = useCatalog()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const category = getCategoryBySlug(categories, slug)
  const name = category ? localized(category.name, locale) : ''
  const description = category?.description ? localized(category.description, locale) : ''
  const seoDescription = description
    ? description
    : name
      ? `تسوّق ${name} من الأدوات المتوفرة في Modern Home، بالسعر بالجنيه المصري.`
      : t('categoriesPage.seoDescription')

  const query: CatalogQuery = {
    search: params.get('search') ?? '',
    material: params.get('material') ?? '',
    categorySlug: slug,
    sort: parseSort(params.get('sort')),
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
  }
  const filtered = Boolean(query.search || query.minPrice || query.maxPrice || query.sort !== 'newest')

  const visible = useMemo(
    () =>
      filterAndSortProducts(products, categories, {
        search: query.search,
        material: query.material,
        categorySlug: slug,
        minPrice: query.minPrice ? Number(query.minPrice) : undefined,
        maxPrice: query.maxPrice ? Number(query.maxPrice) : undefined,
        sort: query.sort,
      }),
    [products, categories, query.search, query.material, query.minPrice, query.maxPrice, query.sort, slug],
  )

  usePageSeo({
    title: name || t('categoriesPage.seoTitle'),
    description: seoDescription,
    path: `/categories/${slug}`,
    noindex: (ready && !category) || filtered,
    jsonLd:
      category && !filtered
        ? [
            breadcrumbJsonLd([
              { name: t('nav.categories'), path: '/categories' },
              { name, path: `/categories/${slug}` },
            ]),
            itemListJsonLd(
              name,
              visible
                .filter((product) => product.isVisible)
                .map((product) => ({
                  name: localized(product.name, locale),
                  path: getProductPath(product),
                })),
            ),
          ]
        : undefined,
  })

  function updateParam(key: keyof CatalogQuery, value: string) {
    if (key === 'categorySlug') {
      navigate(value ? `/categories/${value}` : '/products')
      return
    }
    const next = new URLSearchParams(params)
    if (!value || (key === 'sort' && value === 'newest')) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  if (ready && !category) {
    return (
      <EmptyState
        title={t('product.notFoundTitle')}
        description={t('categoriesPage.seoDescription')}
        actionLabel={t('nav.categories')}
        actionTo="/categories"
      />
    )
  }

  return (
    <section className="catalog-section catalog-page">
      <CatalogBrowser
        eyebrow={t('categoriesPage.eyebrow')}
        title={name || t('categoriesPage.title')}
        titleLevel="h1"
        description={seoDescription}
        sourceProducts={products}
        visibleProducts={visible}
        loading={!ready}
        query={query}
        onChange={updateParam}
        onReset={() => setParams({}, { replace: true })}
        emptyTitle={t('products.emptyTitle')}
        emptyDescription={t('products.emptyDescription')}
      />
    </section>
  )
}

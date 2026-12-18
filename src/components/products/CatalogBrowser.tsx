import { useMemo } from 'react'
import { useCatalog } from '../../context/CatalogContext'
import { categoriesWithProducts } from '../../services/catalog'
import { ProductCardSkeleton } from '../common/Loading'
import ProductFilters from './ProductFilters'
import ProductGrid, { ProductGridShell } from './ProductGrid'
import ProductSearch from './ProductSearch'
import type { Product, ProductSortOption } from '../../types/product'

export interface CatalogQuery {
  search: string
  material: string
  categorySlug: string
  sort: ProductSortOption
  minPrice: string
  maxPrice: string
}

interface CatalogBrowserProps {
  sourceProducts: Product[]
  visibleProducts: Product[]
  loading?: boolean
  query: CatalogQuery
  onChange: (key: keyof CatalogQuery, value: string) => void
  onReset: () => void
  anchorId?: string
  eyebrow?: string
  title?: string
  titleLevel?: 'h1' | 'h2'
  description?: string
  showFilters?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

export default function CatalogBrowser({
  visibleProducts,
  loading = false,
  query,
  onChange,
  onReset,
  anchorId,
  eyebrow,
  title,
  titleLevel = 'h2',
  description,
  showFilters = true,
  emptyTitle,
  emptyDescription,
}: CatalogBrowserProps) {
  const TitleTag = titleLevel === 'h1' ? 'h1' : 'h2'
  const { categories, products } = useCatalog()
  const filterCategories = useMemo(
    () => categoriesWithProducts(categories, products),
    [categories, products],
  )

  return (
    <div id={anchorId} className="catalog-browser">
      <div className="catalog-panel">
        {title ? (
          <header className="catalog-intro">
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <TitleTag>{title}</TitleTag>
            {description ? <p>{description}</p> : null}
          </header>
        ) : null}

        <ProductSearch value={query.search} onChange={(value) => onChange('search', value)} />
        {showFilters ? (
          <ProductFilters
            categories={filterCategories}
            categorySlug={query.categorySlug}
            sort={query.sort}
            minPrice={query.minPrice}
            maxPrice={query.maxPrice}
            onCategoryChange={(slug) => onChange('categorySlug', slug)}
            onSortChange={(value) => onChange('sort', value)}
            onMinPriceChange={(value) => onChange('minPrice', value)}
            onMaxPriceChange={(value) => onChange('maxPrice', value)}
            onReset={onReset}
            resultCount={loading ? undefined : visibleProducts.length}
          />
        ) : null}
      </div>

      {loading ? (
        <ProductGridShell>
          {Array.from({ length: 8 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </ProductGridShell>
      ) : (
        <ProductGrid
          products={visibleProducts}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />
      )}
    </div>
  )
}

import { useMemo } from 'react'
import CategoryCard from '../components/categories/CategoryCard'
import { useCatalog } from '../context/CatalogContext'
import { useLocale } from '../hooks/useLocale'
import { usePageSeo } from '../hooks/usePageSeo'
import { breadcrumbJsonLd } from '../seo/structuredData'
import { categoriesWithProducts } from '../services/catalog'

export default function CategoriesPage() {
  const { t } = useLocale()
  const { categories, products } = useCatalog()
  const visibleCategories = useMemo(
    () => categoriesWithProducts(categories, products),
    [categories, products],
  )
  usePageSeo({
    title: t('categoriesPage.seoTitle'),
    description: t('categoriesPage.seoDescription'),
    path: '/categories',
    jsonLd: [
      breadcrumbJsonLd([{ name: t('categoriesPage.title'), path: '/categories' }]),
    ],
  })

  return (
    <section className="catalog-section">
      <header className="catalog-intro">
        <p className="eyebrow">{t('categoriesPage.eyebrow')}</p>
        <h1>{t('categoriesPage.title')}</h1>
        <p>{t('categoriesPage.description')}</p>
      </header>

      <div className="category-grid">
        {visibleCategories.map((category) => (
          <CategoryCard key={category.id} category={category} />
        ))}
      </div>
    </section>
  )
}

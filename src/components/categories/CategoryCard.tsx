import { Link } from 'react-router-dom'
import { useCatalog } from '../../context/CatalogContext'
import { useLocale } from '../../hooks/useLocale'
import { localized } from '../../i18n/types'
import type { Category } from '../../types/category'
import { isFallbackImage } from '../../utils/images'
import DirectionalArrow from '../common/DirectionalArrow'
import SafeImage from '../common/SafeImage'

export default function CategoryCard({ category }: { category: Category }) {
  const { locale } = useLocale()
  const { products } = useCatalog()
  const name = localized(category.name, locale)
  const cover =
    products.find(
      (product) =>
        product.categoryId === category.id &&
        product.isVisible &&
        product.image &&
        !isFallbackImage(product.image),
    )?.image ?? category.image

  return (
    <Link to={`/categories/${category.slug}`} className="category-tile">
      <SafeImage src={cover} alt={name} loading="lazy" decoding="async" />
      <span className="category-tile-label">
        <span>{name}</span>
        <DirectionalArrow size={18} />
      </span>
    </Link>
  )
}

import { ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import DirectionalArrow from '../common/DirectionalArrow'
import { useCatalog } from '../../context/CatalogContext'
import { useCart } from '../../hooks/useCart'
import { useLocale } from '../../hooks/useLocale'
import { getCategoryName } from '../../services/catalog'
import type { Product } from '../../types/product'
import { localized } from '../../i18n/types'
import { storeConfig } from '../../config/store'
import { FALLBACK_IMAGE } from '../../utils/images'
import { formatAmount } from '../../utils/currency'
import { getProductDiscount, getProductPath } from '../../utils/product'
export default function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart()
  const { categories } = useCatalog()
  const { locale, t } = useLocale()
  const name = localized(product.name, locale)
  const path = getProductPath(product)
  const discount = getProductDiscount(product)
  const currency = localized(storeConfig.currencyLabel, locale)
  return (
    <article className="refined-product">
      <Link to={path} className="refined-product-image">
        <img
          src={product.image}
          alt={name}
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_IMAGE)
              e.currentTarget.src = FALLBACK_IMAGE
          }}
        />
        {discount ? (
          <span className="product-badge product-badge--sale" aria-label={t('common.discount', { percent: discount })}>
            {locale === 'ar'
              ? `خصم ${discount.toLocaleString('ar-EG')}\u066A`
              : `${discount}% off`}
          </span>
        ) : product.isNew ? (
          <span className="product-badge product-badge--new">{t('common.new')}</span>
        ) : null}
      </Link>
      <div className="refined-product-copy">
        <p className="product-category">{getCategoryName(categories, product.categoryId, locale)}</p>
        <Link to={path}>
          <h3>{name}</h3>
        </Link>
        <div className="product-spec-chips">
          {product.specifications?.slice(0, 2).map((s, i) => (
            <span key={i}>{localized(s.value, locale)}</span>
          ))}
        </div>
        <div className="product-prices">
          <strong>
            <span className="product-price-amount">{formatAmount(product.price, locale)}</span>
            <span className="product-price-currency">{currency}</span>
          </strong>
          {product.oldPrice && product.oldPrice > product.price ? (
            <del className="product-price-was">
              <span>{formatAmount(product.oldPrice, locale)}</span>
            </del>
          ) : null}
        </div>
        <div className="product-card-actions">
          <Link to={path} className="product-card-details">
            <DirectionalArrow size={16} />
            <span>{t('common.details')}</span>
          </Link>
          <button
            type="button"
            className="product-card-cart"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product)}
            aria-label={
              product.stock <= 0
                ? t('product.outOfStock')
                : t('product.addAria', { name })
            }
          >
            <ShoppingBag size={16} strokeWidth={2} aria-hidden />
            <span>
              {product.stock <= 0
                ? locale === 'ar'
                  ? 'غير متوفر'
                  : 'Unavailable'
                : t('common.addToCart')}
            </span>
          </button>
        </div>
      </div>
    </article>
  )
}

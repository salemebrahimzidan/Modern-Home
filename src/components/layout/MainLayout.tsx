import { Link, useLocation } from 'react-router-dom'
import { Package, ShoppingBag } from 'lucide-react'
import type { ReactNode } from 'react'
import Footer from './Footer'
import Navbar from './Navbar'
import GoogleAnalytics from '../analytics/GoogleAnalytics'
import { FloatingWhatsAppButton } from '../common/WhatsAppButton'
import ToastViewport from '../common/ToastViewport'
import { useLocale } from '../../hooks/useLocale'
import { useCart } from '../../hooks/useCart'
import { useEffect } from 'react'

export default function MainLayout({ children }: { children: ReactNode }) {
  const { t, locale } = useLocale()
  const { getCartItemsCount } = useCart()
  const { pathname, hash } = useLocation()
  const cartCount = getCartItemsCount()
  const productDetails = /^\/products\/[^/]+\/?$/.test(pathname)
  const onePage = false
  const hideFooter = productDetails
  useEffect(() => {
    if (!/^\/(cart|login|register|account|my-orders|order)(\/|$)/.test(pathname)) return
    let meta = document.head.querySelector('meta[name="robots"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'robots')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', 'noindex, nofollow')
  }, [pathname])
  useEffect(() => {
    if (hash) {
      requestAnimationFrame(() =>
        document.getElementById(hash.slice(1))?.scrollIntoView(),
      )
    } else {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash])

  return (
    <div
      className={[
        'flex max-w-[100vw] flex-col overflow-x-clip',
        productDetails ? 'has-purchase-dock' : '',
        onePage ? 'h-svh overflow-hidden' : 'min-h-svh',
      ].join(' ')}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-white"
      >
        {t('common.skipToContent')}
      </a>
      <div className="sticky top-0 z-40">
        <Navbar />
      </div>
      <main
        id="main-content"
        className={
          onePage
            ? 'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
            : 'min-w-0 flex-1'
        }
      >
        {children}
      </main>
      {hideFooter ? null : <Footer />}
      <GoogleAnalytics />
      <FloatingWhatsAppButton />
      {pathname !== '/cart' && !productDetails && (
        <nav
          className="mobile-shopping-bar"
          aria-label={locale === 'ar' ? 'التسوق السريع' : 'Quick shopping'}
        >
          <Link to="/products" className="mobile-shopping-bar-link">
            <Package size={16} aria-hidden />
            <span>{t('nav.products')}</span>
          </Link>
          <Link
            to="/cart"
            className="mobile-shopping-bar-link mobile-shopping-bar-cart"
            aria-label={
              cartCount > 0 ? t('nav.cartAriaCount', { count: cartCount }) : t('nav.cartAria')
            }
          >
            <span className="mobile-shopping-bar-cart-icon">
              <ShoppingBag size={16} aria-hidden />
              {cartCount > 0 ? (
                <span className="mobile-shopping-bar-count">{cartCount}</span>
              ) : null}
            </span>
            <span>{t('common.cart')}</span>
          </Link>
        </nav>
      )}
      <ToastViewport />
      <Link to="/cart" className="sr-only">
        {t('common.cart')}
      </Link>
    </div>
  )
}

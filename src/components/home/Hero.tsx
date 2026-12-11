import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../../context/CatalogContext'
import { useLocale } from '../../hooks/useLocale'
import { localized } from '../../i18n/types'
import { getFeaturedProducts, getOfferProducts } from '../../services/catalog'
import type { Product } from '../../types/product'
import { FALLBACK_IMAGE } from '../../utils/images'
import { getProductDiscount, getProductPath } from '../../utils/product'

const SLIDE_LIMIT = 8

function bannerProducts(products: Product[]): Product[] {
  const seen = new Set<string>()
  const slides: Product[] = []
  const withPhoto = products.filter((product) => product.image && product.image !== FALLBACK_IMAGE)
  const source = withPhoto.length > 0 ? withPhoto : products
  for (const product of [...getOfferProducts(source), ...getFeaturedProducts(source, SLIDE_LIMIT), ...source]) {
    if (seen.has(product.id)) continue
    seen.add(product.id)
    slides.push(product)
    if (slides.length === SLIDE_LIMIT) break
  }
  return slides
}

export default function Hero() {
  const { locale } = useLocale()
  const { products, ready } = useCatalog()
  const ar = locale === 'ar'
  const slides = useMemo(() => bannerProducts(products), [products])
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [width, setWidth] = useState(0)
  const viewportRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef({ x: 0, dragging: false, moved: false })

  const count = slides.length
  const active = count === 0 ? 0 : index % count

  useEffect(() => {
    setIndex(0)
  }, [count])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const measure = () => setWidth(viewport.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [ready, count])

  useEffect(() => {
    if (paused || count < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count)
    }, 3000)
    return () => window.clearInterval(timer)
  }, [paused, count, active])

  function step(direction: 1 | -1) {
    if (count < 2) return
    setIndex((current) => (current + direction + count) % count)
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    dragRef.current = { x: event.clientX, dragging: true, moved: false }
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.dragging) return
    const delta = event.clientX - dragRef.current.x
    dragRef.current.dragging = false
    if (Math.abs(delta) < 48) return
    dragRef.current.moved = true
    const forward = ar ? delta > 0 : delta < 0
    step(forward ? 1 : -1)
    window.requestAnimationFrame(() => {
      dragRef.current.moved = false
    })
  }

  if (!ready) {
    return (
      <section className="home-banner" aria-hidden>
        <div className="home-banner-viewport home-banner-viewport--loading" />
      </section>
    )
  }

  if (count === 0) return null

  const PrevIcon = ar ? ChevronRight : ChevronLeft
  const NextIcon = ar ? ChevronLeft : ChevronRight
  const shift = (ar ? 1 : -1) * active * width

  return (
    <section
      className="home-banner"
      aria-roledescription="carousel"
      aria-label={ar ? 'شريط العروض' : 'Offers'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="home-banner-viewport"
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragRef.current.dragging = false
        }}
      >
        <div
          className="home-banner-track"
          style={{ transform: `translate3d(${shift}px, 0, 0)` }}
        >
          {slides.map((product, slideIndex) => {
            const name = localized(product.name, locale)
            const discount = getProductDiscount(product)
            const showImage = (event: React.SyntheticEvent<HTMLImageElement>) => {
              if (event.currentTarget.src !== FALLBACK_IMAGE) {
                event.currentTarget.src = FALLBACK_IMAGE
              }
            }
            return (
              <Link
                key={product.id}
                to={getProductPath(product)}
                className="home-banner-slide"
                aria-label={name}
                aria-hidden={slideIndex !== active}
                tabIndex={slideIndex === active ? 0 : -1}
                onClick={(event) => {
                  if (!dragRef.current.moved) return
                  event.preventDefault()
                  dragRef.current.moved = false
                }}
              >
                {discount ? (
                  <span className="home-banner-kicker">
                    {ar ? `خصم ${discount.toLocaleString('ar-EG')}٪` : `${discount}% off`}
                  </span>
                ) : null}
                <div className="home-banner-photo">
                  <img
                    className="home-banner-photo-fill"
                    src={product.image}
                    alt=""
                    aria-hidden
                    loading={slideIndex === 0 ? 'eager' : 'lazy'}
                    onError={showImage}
                  />
                  <img
                    className="home-banner-photo-main"
                    src={product.image}
                    alt=""
                    fetchPriority={slideIndex === 0 ? 'high' : 'auto'}
                    loading={slideIndex === 0 ? 'eager' : 'lazy'}
                    onError={showImage}
                  />
                </div>
              </Link>
            )
          })}
        </div>
        {count > 1 ? (
          <>
            <button
              type="button"
              className="home-banner-arrow home-banner-arrow--prev"
              aria-label={ar ? 'السابق' : 'Previous'}
              onClick={() => step(-1)}
            >
              <PrevIcon size={22} aria-hidden />
            </button>
            <button
              type="button"
              className="home-banner-arrow home-banner-arrow--next"
              aria-label={ar ? 'التالي' : 'Next'}
              onClick={() => step(1)}
            >
              <NextIcon size={22} aria-hidden />
            </button>
          </>
        ) : null}
      </div>
      {count > 1 ? (
        <div className="home-banner-dots">
          {slides.map((product, slideIndex) => (
            <button
              key={product.id}
              type="button"
              className={slideIndex === active ? 'is-active' : undefined}
              aria-label={ar ? `العرض ${slideIndex + 1}` : `Offer ${slideIndex + 1}`}
              aria-current={slideIndex === active ? 'true' : undefined}
              onClick={() => setIndex(slideIndex)}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

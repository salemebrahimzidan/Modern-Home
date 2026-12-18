import { useEffect, useMemo, useState } from 'react'
import { useLocale } from '../../hooks/useLocale'
import { FALLBACK_IMAGE } from '../../utils/images'
import SafeImage from '../common/SafeImage'

export interface GalleryColorOption {
  name: string
  image: string
}

interface ProductGalleryProps {
  images: string[]
  alt: string
  colors?: GalleryColorOption[]
  selectedColor?: string
  onColorChange?: (color: string) => void
}

export default function ProductGallery({
  images,
  alt,
  colors = [],
  selectedColor = '',
  onColorChange,
}: ProductGalleryProps) {
  const { t } = useLocale()
  const safeImages = images.length > 0 ? images : [FALLBACK_IMAGE]
  const [active, setActive] = useState(0)
  const current = safeImages[Math.min(active, safeImages.length - 1)]
  const showColors = colors.length > 1 && typeof onColorChange === 'function'
  const imageKey = useMemo(() => images.join('|'), [images])

  useEffect(() => {
    setActive(0)
  }, [selectedColor, imageKey])

  const thumbs = showColors
    ? colors.map((option) => ({
        key: option.name,
        src: option.image,
        selected: option.name === selectedColor,
        label: option.name,
        onSelect: () => onColorChange(option.name),
      }))
    : safeImages.map((image, index) => ({
        key: `${image}-${index}`,
        src: image,
        selected: active === index,
        label: t('product.showImage', { n: index + 1 }),
        onSelect: () => setActive(index),
      }))

  if (thumbs.length <= 1) {
    return (
      <div className="overflow-hidden bg-[#eeeee7]">
        <SafeImage
          src={current}
          alt={alt}
          fetchPriority="high"
          decoding="async"
          className="aspect-square w-full object-cover"
        />
      </div>
    )
  }

  return (
    <div>
      <div className="overflow-hidden bg-[#eeeee7]">
        <SafeImage
          src={current}
          alt={alt}
          fetchPriority="high"
          decoding="async"
          className="aspect-square w-full object-cover"
        />
      </div>

      <div className="mt-3">
        {showColors && selectedColor ? (
          <p className="mb-2 text-sm font-semibold text-ink">
            {t('product.color')}
            <span className="font-medium text-muted"> — {selectedColor}</span>
          </p>
        ) : null}
        <div
          className="flex gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label={showColors ? t('product.color') : undefined}
        >
          {thumbs.map((thumb) => (
            <button
              key={thumb.key}
              type="button"
              onClick={thumb.onSelect}
              aria-label={thumb.label}
              aria-pressed={thumb.selected}
              title={thumb.label}
              className={[
                'group relative h-11 w-11 shrink-0 overflow-hidden border-2 bg-[#f8fafc] transition duration-200 sm:h-12 sm:w-12',
                thumb.selected
                  ? 'border-[#e11d48] shadow-[0_6px_14px_rgba(225,29,72,0.2)]'
                  : 'border-transparent opacity-80 hover:border-slate-300 hover:opacity-100',
              ].join(' ')}
            >
              <SafeImage
                src={thumb.src}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

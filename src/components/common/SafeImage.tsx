import { useEffect, useState, type ImgHTMLAttributes } from 'react'
import { useCatalog } from '../../context/CatalogContext'
import { isStoragePath, stableProductImageUrl } from '../../services/productImages'
import { cacheBustImageUrl, FALLBACK_IMAGE, isFallbackImage, isSignedStorageUrl } from '../../utils/images'

type SafeImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  src: string
}

function alternateUrl(src: string): string | null {
  if (!src || isFallbackImage(src)) return null
  if (isSignedStorageUrl(src)) {
    try {
      const path = decodeURIComponent(new URL(src).pathname.split('/product-images/')[1] ?? '')
      if (isStoragePath(path)) return stableProductImageUrl(path)
    } catch {
      return null
    }
  }
  if (src.includes('/media/product-images/')) return null
  if (isStoragePath(src)) return stableProductImageUrl(src)
  return null
}

export default function SafeImage({ src, alt = '', onError, ...props }: SafeImageProps) {
  const { revision } = useCatalog()
  const preferred = cacheBustImageUrl(src, revision)
  const [current, setCurrent] = useState(preferred)
  const [stage, setStage] = useState<'primary' | 'alternate' | 'fallback'>('primary')

  useEffect(() => {
    setCurrent(preferred)
    setStage('primary')
  }, [preferred])

  return (
    <img
      {...props}
      src={current}
      alt={alt}
      onError={(event) => {
        onError?.(event)
        if (stage === 'fallback' || isFallbackImage(current)) return
        if (stage === 'primary') {
          const next = alternateUrl(src)
          if (next && next !== current) {
            setStage('alternate')
            setCurrent(cacheBustImageUrl(next, revision))
            return
          }
        }
        setStage('fallback')
        setCurrent(FALLBACK_IMAGE)
      }}
    />
  )
}

export function unsplashPhoto(
  id: string,
  size: { width?: number; height?: number } = {},
): string {
  const width = size.width ?? 1000
  const heightQuery = size.height ? `&h=${size.height}` : ''
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}${heightQuery}&q=80`
}

/** Neutral placeholder — never a real product photo (that caused the "same image on all cards" look). */
export const FALLBACK_IMAGE = '/product-placeholder.svg'

export function isSignedStorageUrl(url: string): boolean {
  return /\/object\/sign\/|[?&]token=/i.test(url)
}

export function isFallbackImage(url: string | null | undefined): boolean {
  if (!url) return true
  return (
    url === FALLBACK_IMAGE ||
    url.startsWith(`${FALLBACK_IMAGE}?`) ||
    url.includes('images.unsplash.com/photo-1556912173-46c336c7fd55')
  )
}

/** Bust browser cache for unsigned image URLs. Signed URLs must stay unchanged. */
export function cacheBustImageUrl(url: string, revision: number): string {
  if (!url || isFallbackImage(url) || isSignedStorageUrl(url)) return url
  try {
    const parsed = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'https://modernhome1311.com')
    parsed.searchParams.set('v', String(revision))
    if (url.startsWith('http')) return parsed.toString()
    return `${parsed.pathname}${parsed.search}`
  } catch {
    const joiner = url.includes('?') ? '&' : '?'
    return `${url}${joiner}v=${revision}`
  }
}

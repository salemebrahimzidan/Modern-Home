import { ensureEnv } from '../scripts/seo-feed.mjs'

const STORAGE_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/i

export async function GET(request) {
  ensureEnv()
  const url = new URL(request.url)
  const path = `${url.searchParams.get('productId') ?? ''}/${url.searchParams.get('imageFile') ?? ''}`
  if (!STORAGE_PATH.test(path)) return new Response('Not found', { status: 404 })

  const supabaseUrl = process.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!supabaseUrl || !key) return new Response('Not found', { status: 404 })

  const upstream = await fetch(`${supabaseUrl}/storage/v1/object/product-images/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  })
  const type = upstream.headers.get('content-type') ?? ''
  if (!upstream.ok || !type.startsWith('image/')) {
    return new Response('Not found', {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    })
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': type,
      // Short cache only — never immutable, so replaced product photos refresh.
      'Cache-Control': 'public, max-age=300, must-revalidate',
    },
  })
}

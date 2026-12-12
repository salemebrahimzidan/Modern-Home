import { loadCatalog } from '../scripts/seo-data.mjs'
import { ensureEnv, renderSitemap, xmlResponse } from '../scripts/seo-feed.mjs'

export async function GET() {
  ensureEnv()
  const { products, categories } = await loadCatalog()
  return xmlResponse(renderSitemap(products, categories))
}

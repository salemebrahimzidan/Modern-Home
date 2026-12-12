import { loadCatalog } from '../scripts/seo-data.mjs'
import { ensureEnv, renderMerchant, xmlResponse } from '../scripts/seo-feed.mjs'

export async function GET() {
  ensureEnv()
  const { products } = await loadCatalog()
  return xmlResponse(renderMerchant(products))
}

import { sitemapXml, type SitemapProduct, type SitemapCollection } from '../utils/sitemap'

const SITEMAP_CACHE_TTL_MS = 60 * 60_000

let cachedXml: string | null = null
let cachedAt = 0

async function buildSitemap(siteUrl: string): Promise<string> {
  const apiBase = process.env.NUXT_API_INTERNAL_URL ?? 'http://localhost:3000'
  const [products, categories, collections, sale] = await Promise.all([
    $fetch<SitemapProduct[]>(`${apiBase}/products/sitemap-data`),
    $fetch<{ slug: string }[]>(`${apiBase}/categories`),
    $fetch<SitemapCollection[]>(`${apiBase}/gallery/collections`).catch(() => []),
    $fetch<{ total: number }>(`${apiBase}/products?onSale=true&limit=1`).catch(() => null),
  ])
  return sitemapXml(siteUrl, products, categories, collections, (sale?.total ?? 0) > 0)
}

export default defineEventHandler(async (event) => {
  const siteUrl = useRuntimeConfig(event).public.siteUrl

  if (!cachedXml || Date.now() - cachedAt > SITEMAP_CACHE_TTL_MS) {
    try {
      cachedXml = await buildSitemap(siteUrl)
      cachedAt = Date.now()
    } catch (e) {
      console.error('Sitemap build failed', e)
      if (!cachedXml) throw createError({ statusCode: 503, statusMessage: 'Sitemap temporarily unavailable' })
    }
  }

  setHeader(event, 'content-type', 'application/xml')
  return cachedXml
})

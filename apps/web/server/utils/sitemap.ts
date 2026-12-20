import { escapeXml } from './xml'

export type SitemapProduct = { slug: string; updatedAt: string; images?: string[] }
export type SitemapCollection = { items: { imageUrl: string }[] }

function urlTag(loc: string, lastmod?: string, images: string[] = []) {
  const tags = [...new Set(images)]
    .filter((url) => /^https?:\/\//i.test(url))
    .slice(0, 1000)
    .map((url) => `<image:image><image:loc>${escapeXml(url)}</image:loc></image:image>`)
    .join('')
  return `  <url><loc>${escapeXml(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}${tags}</url>`
}

export function sitemapXml(
  site: string,
  products: SitemapProduct[],
  categories: { slug: string }[],
  collections: SitemapCollection[],
  hasSale: boolean,
) {
  const urls = [
    urlTag(`${site}/`),
    urlTag(`${site}/gallery`, undefined, collections.flatMap((c) => c.items.map((item) => item.imageUrl))),
    urlTag(`${site}/shop`),
    ...(hasSale ? [urlTag(`${site}/shop/on-sale`)] : []),
    ...categories.map((c) => urlTag(`${site}/shop/${c.slug}`)),
    ...products.map((p) => urlTag(`${site}/product/${p.slug}`, p.updatedAt.slice(0, 10), p.images)),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>`
}

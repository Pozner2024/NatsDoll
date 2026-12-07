import { createHash } from 'node:crypto'
import { escapeXml, truncate } from './xml'

export type PinterestProduct = {
  id: string
  slug: string
  name: string
  description: string
  image: string | null
  images?: string[]
  categorySlug: string
  createdAt: string
}

type ScheduledProduct = { product: PinterestProduct; releaseAt: number }
type ScheduledPin = {
  product: PinterestProduct
  releaseAt: number
  image: string
  guid: string | null
}

export const PINTEREST_FEEDS: Record<string, { title: string; categories: string[] }> = {
  'christmas-gifts': { title: 'Christmas Gifts', categories: ['christmas-gifts'] },
  'halloween-gifts': { title: 'Halloween Gifts', categories: ['halloween-gifts'] },
  'valentines-day-gifts': { title: "Valentine's Day Gifts", categories: ['valentines-day-gifts'] },
  'dollhouse-miniature': { title: 'Dollhouse Miniature', categories: ['dollhouse-miniature'] },
  'art-dolls': { title: 'Art Dolls', categories: ['art-dolls'] },
  'birthday-gifts': { title: 'Birthday Gifts', categories: ['birthday-gifts'] },
  'motivational-gifts': { title: 'Motivational Gifts', categories: ['motivational-gifts'] },
  'graduation-gifts': { title: 'Graduation Gifts', categories: ['graduation-gifts'] },
  'party-favors': { title: 'Wedding & Party Favors', categories: ['party-favors-bulk', 'cake-toppers'] },
}

export const PINS_PER_DAY = 8
export const FEED_START_MS = Date.parse('2026-10-28T00:00:00Z')
export const EXTRA_PINS_PER_DAY = 4
export const EXTRA_FEED_START_MS = Date.parse('2026-12-07T00:00:00Z')

const DAY_MS = 24 * 60 * 60_000
const FEED_MAX_ITEMS = 200
const TITLE_MAX_LENGTH = 100
const DESCRIPTION_MAX_LENGTH = 500

function shuffleKey(id: string): string {
  return createHash('md5').update(id).digest('hex')
}

function feedKeyOf(categorySlug: string): string {
  return Object.keys(PINTEREST_FEEDS).find((key) => PINTEREST_FEEDS[key]?.categories.includes(categorySlug)) ?? categorySlug
}

function interleaveByFeed(products: PinterestProduct[], salt = ''): PinterestProduct[] {
  const groups = new Map<string, PinterestProduct[]>()
  for (const product of products) {
    const key = feedKeyOf(product.categorySlug)
    groups.set(key, [...(groups.get(key) ?? []), product])
  }

  const queues = [...groups.keys()]
    .sort()
    .map((key) => (groups.get(key) ?? []).sort((a, b) => shuffleKey(`${a.id}${salt}`).localeCompare(shuffleKey(`${b.id}${salt}`))))
  const longest = Math.max(0, ...queues.map((q) => q.length))

  return Array.from({ length: longest }, (_, round) => queues.flatMap((q) => q[round] ?? []))
    .flat()
}

export function scheduleReleases(
  products: PinterestProduct[],
  startMs = FEED_START_MS,
  perDay = PINS_PER_DAY,
): ScheduledProduct[] {
  const backlog = interleaveByFeed(products.filter((p) => Date.parse(p.createdAt) < startMs))
  const fresh = products
    .filter((p) => Date.parse(p.createdAt) >= startMs)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))

  return [...backlog, ...fresh].map((product, i) => ({
    product,
    releaseAt: Math.max(startMs + Math.floor((i * DAY_MS) / perDay), Date.parse(product.createdAt)),
  }))
}

export function scheduleExtraReleases(
  products: PinterestProduct[],
  startMs = EXTRA_FEED_START_MS,
  perDay = EXTRA_PINS_PER_DAY,
): ScheduledPin[] {
  const maxImages = Math.max(0, ...products.map((p) => p.images?.length ?? 0))
  const ordered: Array<{ product: PinterestProduct; image: string; imageIndex: number }> = []

  for (let imageIndex = 1; imageIndex < maxImages; imageIndex++) {
    const layer = products.filter((p) => Boolean(p.images?.[imageIndex]))
    const backlog = interleaveByFeed(
      layer.filter((p) => Date.parse(p.createdAt) < startMs),
      `:${imageIndex}`,
    )
    const fresh = layer
      .filter((p) => Date.parse(p.createdAt) >= startMs)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))

    for (const product of [...backlog, ...fresh]) {
      const image = product.images?.[imageIndex]
      if (image) {
        ordered.push({ product, image, imageIndex })
      }
    }
  }

  return ordered.map(({ product, image, imageIndex }, i) => ({
    product,
    image,
    guid: `${product.id}:img:${imageIndex}`,
    releaseAt: Math.max(startMs + Math.floor((i * DAY_MS) / perDay), Date.parse(product.createdAt)),
  }))
}

function imageType(url: string): string {
  if (url.endsWith('.png')) return 'image/png'
  if (url.endsWith('.webp')) return 'image/webp'
  return 'image/jpeg'
}

function itemTag(siteUrl: string, { product, releaseAt, image, guid }: ScheduledPin): string {
  const link = `${siteUrl}/product/${product.slug}`
  const guidTag = guid
    ? `<guid isPermaLink="false">${escapeXml(guid)}</guid>`
    : `<guid isPermaLink="true">${escapeXml(link)}</guid>`
  return `    <item>
      <title>${escapeXml(truncate(product.name, TITLE_MAX_LENGTH))}</title>
      <link>${escapeXml(link)}</link>
      ${guidTag}
      <description>${escapeXml(truncate(product.description, DESCRIPTION_MAX_LENGTH))}</description>
      <pubDate>${new Date(releaseAt).toUTCString()}</pubDate>
      <enclosure url="${escapeXml(image)}" type="${imageType(image)}" length="0" />
      <media:content url="${escapeXml(image)}" medium="image" />
    </item>`
}

export function buildPinterestRss(
  feedKey: string,
  products: PinterestProduct[],
  siteUrl: string,
  nowMs: number,
): string | null {
  const feed = PINTEREST_FEEDS[feedKey]
  if (!feed) return null

  const primaryPins: ScheduledPin[] = scheduleReleases(products)
    .filter(({ product }) => Boolean(product.image))
    .map(({ product, releaseAt }) => ({
      product,
      releaseAt,
      image: product.image as string,
      guid: null,
    }))

  const extraPins = scheduleExtraReleases(products)

  const items = [...primaryPins, ...extraPins]
    .filter(({ product, releaseAt }) => releaseAt <= nowMs && feed.categories.includes(product.categorySlug))
    .sort((a, b) => b.releaseAt - a.releaseAt)
    .slice(0, FEED_MAX_ITEMS)
    .map((pin) => itemTag(siteUrl, pin))

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(`NatsDoll — ${feed.title}`)}</title>
    <link>${siteUrl}/</link>
    <description>${escapeXml(`Handmade polymer clay ${feed.title.toLowerCase()} by NatsDoll`)}</description>
${items.join('\n')}
  </channel>
</rss>`
}

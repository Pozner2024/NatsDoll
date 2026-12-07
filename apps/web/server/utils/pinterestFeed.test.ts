import { describe, it, expect } from 'vitest'
import {
  buildPinterestRss,
  scheduleReleases,
  scheduleExtraReleases,
  FEED_START_MS,
  PINS_PER_DAY,
  EXTRA_FEED_START_MS,
  EXTRA_PINS_PER_DAY,
  type PinterestProduct,
} from './pinterestFeed'

const DAY_MS = 24 * 60 * 60_000
const SITE = 'https://natsdoll.com'

function product(overrides: Partial<PinterestProduct>): PinterestProduct {
  return {
    id: 'p1',
    slug: 'p-1',
    name: 'Product',
    description: 'Description',
    image: 'https://example.com/1.webp',
    categorySlug: 'christmas-gifts',
    createdAt: '2026-06-01T00:00:00.000Z',
    ...overrides,
  }
}

function backlog(count: number, categorySlug = 'christmas-gifts'): PinterestProduct[] {
  return Array.from({ length: count }, (_, i) => product({ id: `id-${i}`, slug: `p-${i}`, categorySlug }))
}

describe('scheduleReleases', () => {
  it('spreads releases evenly through the day', () => {
    const releases = scheduleReleases(backlog(PINS_PER_DAY + 1)).map((s) => s.releaseAt)
    const interval = DAY_MS / PINS_PER_DAY

    expect(releases).toEqual(Array.from({ length: PINS_PER_DAY + 1 }, (_, i) => FEED_START_MS + i * interval))
  })

  it('keeps the same order regardless of input order', () => {
    const items = backlog(10)
    const a = scheduleReleases(items).map((s) => s.product.id)
    const b = scheduleReleases([...items].reverse()).map((s) => s.product.id)

    expect(a).toEqual(b)
  })

  it('alternates feeds so every feed gets an item in the first round', () => {
    const items = [...backlog(5, 'christmas-gifts'), ...backlog(5, 'art-dolls').map((p) => ({ ...p, id: `a-${p.id}` }))]
    const firstRound = scheduleReleases(items).slice(0, 2).map((s) => s.product.categorySlug)

    expect(firstRound.sort()).toEqual(['art-dolls', 'christmas-gifts'])
  })

  it('queues products created after the start behind the backlog', () => {
    const fresh = product({ id: 'new', createdAt: new Date(FEED_START_MS + 1).toISOString() })
    const scheduled = scheduleReleases([fresh, ...backlog(PINS_PER_DAY * 2)])

    expect(scheduled.at(-1)?.product.id).toBe('new')
    expect(scheduled.at(-1)?.releaseAt).toBe(FEED_START_MS + 2 * DAY_MS)
  })

  it('releases a new product at creation time once the backlog is done', () => {
    const createdAt = FEED_START_MS + 30 * DAY_MS
    const scheduled = scheduleReleases([product({ id: 'new', createdAt: new Date(createdAt).toISOString() })])

    expect(scheduled[0]?.releaseAt).toBe(createdAt)
  })
})

describe('buildPinterestRss', () => {
  it('returns null for an unknown feed', () => {
    expect(buildPinterestRss('unknown', backlog(1), SITE, FEED_START_MS)).toBeNull()
  })

  it('includes only released products of the feed categories', () => {
    const items = [...backlog(PINS_PER_DAY * 2), product({ id: 'other', slug: 'other', categorySlug: 'art-dolls' })]
    const xml = buildPinterestRss('christmas-gifts', items, SITE, FEED_START_MS + DAY_MS - 1) ?? ''

    expect(xml).not.toContain('/product/other')
    expect(xml.match(/<item>/g)?.length).toBeLessThanOrEqual(PINS_PER_DAY)
  })

  it('combines several categories in one feed', () => {
    const items = [
      product({ id: 'a', slug: 'bulk', categorySlug: 'party-favors-bulk' }),
      product({ id: 'b', slug: 'topper', categorySlug: 'cake-toppers' }),
    ]
    const xml = buildPinterestRss('party-favors', items, SITE, FEED_START_MS + DAY_MS) ?? ''

    expect(xml).toContain(`${SITE}/product/bulk`)
    expect(xml).toContain(`${SITE}/product/topper`)
  })

  it('skips products without an image and escapes text', () => {
    const items = [
      product({ id: 'a', slug: 'a', name: 'Salt & Pepper <3' }),
      product({ id: 'b', slug: 'b', image: null }),
    ]
    const xml = buildPinterestRss('christmas-gifts', items, SITE, FEED_START_MS + DAY_MS) ?? ''

    expect(xml).toContain('<title>Salt &amp; Pepper &lt;3</title>')
    expect(xml).toContain('<enclosure url="https://example.com/1.webp" type="image/webp" length="0" />')
    expect(xml).not.toContain('/product/b<')
  })

  it('shows nothing before the feed start', () => {
    const xml = buildPinterestRss('christmas-gifts', backlog(3), SITE, FEED_START_MS - 1) ?? ''

    expect(xml).not.toContain('<item>')
  })

  it('publishes extra product images from EXTRA_FEED_START_MS with unique non-permalink guids', () => {
    const items = [
      product({
        id: 'p1',
        slug: 'santa-doll',
        image: 'https://example.com/1.webp',
        images: ['https://example.com/1.webp', 'https://example.com/2.webp', 'https://example.com/3.webp'],
      }),
    ]

    const beforeExtra = buildPinterestRss('christmas-gifts', items, SITE, EXTRA_FEED_START_MS - 1) ?? ''
    expect(beforeExtra).toContain(`<guid isPermaLink="true">${SITE}/product/santa-doll</guid>`)
    expect(beforeExtra).not.toContain('p1:img:1')

    const afterExtra = buildPinterestRss('christmas-gifts', items, SITE, EXTRA_FEED_START_MS + DAY_MS) ?? ''
    expect(afterExtra).toContain('<guid isPermaLink="false">p1:img:1</guid>')
    expect(afterExtra).toContain('<enclosure url="https://example.com/2.webp" type="image/webp" length="0" />')
    expect(afterExtra).toContain('<guid isPermaLink="false">p1:img:2</guid>')
    expect(afterExtra).toContain('<enclosure url="https://example.com/3.webp" type="image/webp" length="0" />')
  })
})

describe('scheduleExtraReleases', () => {
  it('schedules all second photos before third photos at EXTRA_PINS_PER_DAY rate', () => {
    const items = [
      product({ id: 'p1', images: ['https://example.com/a1.webp', 'https://example.com/a2.webp', 'https://example.com/a3.webp'] }),
      product({ id: 'p2', images: ['https://example.com/b1.webp', 'https://example.com/b2.webp'] }),
    ]

    const extra = scheduleExtraReleases(items)
    const interval = DAY_MS / EXTRA_PINS_PER_DAY

    expect(extra).toHaveLength(3)
    expect(extra.slice(0, 2).map((e) => e.guid).sort()).toEqual(['p1:img:1', 'p2:img:1'])
    expect(extra[2]?.guid).toBe('p1:img:2')
    expect(extra.map((e) => e.releaseAt)).toEqual([
      EXTRA_FEED_START_MS,
      EXTRA_FEED_START_MS + interval,
      EXTRA_FEED_START_MS + 2 * interval,
    ])
  })
})

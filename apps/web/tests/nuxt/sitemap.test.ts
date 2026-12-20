import { describe, expect, it } from 'vitest'
import { sitemapXml } from '../../server/utils/sitemap'

describe('sitemapXml', () => {
  it('links photo URLs to their own pages and excludes empty sales', () => {
    const photo = 'https://storage.example/p.webp?w=700&h=900'
    const xml = sitemapXml('https://natsdoll.com', [
      { slug: 'bear', updatedAt: '2026-12-19T13:00:00Z', images: [photo, photo] },
    ], [{ slug: 'art-dolls' }], [{ items: [{ imageUrl: 'https://storage.example/doll.webp' }] }], false)
    const doc = new DOMParser().parseFromString(xml, 'application/xml')
    expect(doc.querySelector('parsererror')).toBeNull()
    const pages = Array.from(doc.getElementsByTagName('url'))
    expect(pages).toHaveLength(5)
    expect(xml).not.toContain('on-sale')
    expect(pages[1]?.getElementsByTagName('image:loc')[0]?.textContent).toBe('https://storage.example/doll.webp')
    const images = pages[4]?.getElementsByTagName('image:loc')
    expect(images).toHaveLength(1)
    expect(images?.[0]?.textContent).toBe(photo)
    expect(sitemapXml('https://natsdoll.com', [], [], [], true)).toContain('/shop/on-sale')
  })
})
